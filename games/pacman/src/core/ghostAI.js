/**
 * @fileoverview Ghost AI system for Pac-Man.
 * Implements four distinct ghost personalities with BFS pathfinding.
 * All functions are pure and have zero DOM dependency.
 */

import {
  DIRECTION,
  GHOST_PERSONALITY,
  GHOST_MODE,
  GHOST_HOUSE,
  CLYDE,
  PINKY,
} from '../config.js';
import { isWall } from './maze.js';

/**
 * BFS pathfinding to find the next direction toward a target.
 * Returns the direction to move from `from` that leads closest to `to`.
 * Does not allow reversing direction (no 180-degree turn).
 *
 * @param {Set<string>} walls - Wall positions.
 * @param {{x:number,y:number}} from - Current position.
 * @param {{x:number,y:number}} to - Target position.
 * @param {number} width - Maze width.
 * @param {number} height - Maze height.
 * @param {{x:number,y:number}} currentDir - Current movement direction (to prevent reversal).
 * @returns {{x:number,y:number}} Best direction to move, or DIRECTION.NONE if unreachable.
 */
export function bfsNextDirection(walls, from, to, width, height, currentDir) {
  if (from.x === to.x && from.y === to.y) {
    return DIRECTION.NONE;
  }

  const reverse = { x: -currentDir.x, y: -currentDir.y };
  const allDirs = [DIRECTION.UP, DIRECTION.LEFT, DIRECTION.DOWN, DIRECTION.RIGHT];
  const validDirs = allDirs.filter((d) => {
    if (d.x === reverse.x && d.y === reverse.y) {
      return false;
    }
    const nx = from.x + d.x;
    const ny = from.y + d.y;
    return nx >= 0 && nx < width && ny >= 0 && ny < height && !isWall(walls, nx, ny);
  });

  if (validDirs.length === 0) {
    // If stuck, allow reverse
    const fallback = allDirs.filter((d) => {
      const nx = from.x + d.x;
      const ny = from.y + d.y;
      return nx >= 0 && nx < width && ny >= 0 && ny < height && !isWall(walls, nx, ny);
    });
    return fallback.length > 0 ? fallback[0] : DIRECTION.NONE;
  }

  // BFS from each valid neighbor, find which one reaches target in fewest steps
  let bestDir = validDirs[0];
  let bestDist = Infinity;

  for (const dir of validDirs) {
    const startKey = `${from.x + dir.x},${from.y + dir.y}`;
    const dist = bfsDistance(walls, startKey, to, width, height);
    if (dist < bestDist) {
      bestDist = dist;
      bestDir = dir;
    }
  }

  return bestDir;
}

/**
 * Compute BFS distance from a starting key to a target position.
 *
 * @param {Set<string>} walls
 * @param {string} startKey - "x,y" format start.
 * @param {{x:number,y:number}} target
 * @param {number} width
 * @param {number} height
 * @returns {number} Distance in steps, or Infinity if unreachable.
 */
export function bfsDistance(walls, startKey, target, width, height) {
  const queue = [{ key: startKey, dist: 0 }];
  const visited = new Set();
  visited.add(startKey);
  const targetKey = `${target.x},${target.y}`;

  const dirs = [DIRECTION.UP, DIRECTION.LEFT, DIRECTION.DOWN, DIRECTION.RIGHT];

  while (queue.length > 0) {
    const { key, dist } = queue.shift();

    if (key === targetKey) {
      return dist;
    }

    const parts = key.split(',');
    const cx = parseInt(parts[0], 10);
    const cy = parseInt(parts[1], 10);

    for (const d of dirs) {
      const nx = cx + d.x;
      const ny = cy + d.y;
      if (nx < 0 || nx >= width || ny < 0 || ny >= height) {
        continue;
      }
      const nKey = `${nx},${ny}`;
      if (visited.has(nKey) || isWall(walls, nx, ny)) {
        continue;
      }
      visited.add(nKey);
      queue.push({ key: nKey, dist: dist + 1 });
    }
  }

  return Infinity;
}

/**
 * Get the target position for a ghost based on its personality and mode.
 *
 * @param {{ personality: string, mode: string }} ghost
 * @param {{ x: number, y: number, dir: object }} pacman - Pac-Man state.
 * @param {{ x: number, y: number }[]} ghosts - All ghosts.
 * @param {object} scatterTargets - Scatter corner targets per personality.
 * @returns {{x:number,y:number}} Target position.
 */
export function getGhostTarget(ghost, pacman, ghosts, scatterTargets) {
  const personality = ghost.personality;
  const mode = ghost.mode;

  if (mode === GHOST_MODE.FRIGHTENED || mode === GHOST_MODE.EATEN) {
    // Frightened ghosts wander randomly, eaten ghosts go home
    if (mode === GHOST_MODE.EATEN) {
      return { x: GHOST_HOUSE.ENTRANCE_X, y: GHOST_HOUSE.ENTRANCE_Y };
    }
    return { x: Math.floor(Math.random() * 28), y: Math.floor(Math.random() * 31) };
  }

  if (mode === GHOST_MODE.SCATTER) {
    return scatterTargets[personality] || { x: 0, y: 0 };
  }

  // CHASE mode: personality-based targeting
  switch (personality) {
    case GHOST_PERSONALITY.BLINKY:
      // Blinky targets Pac-Man directly
      return { x: pacman.x, y: pacman.y };

    case GHOST_PERSONALITY.PINKY: {
      // Pinky targets 4 tiles ahead of Pac-Man
      const tx = pacman.x + pacman.dir.x * PINKY.AMBUSH_OFFSET;
      const ty = pacman.y + pacman.dir.y * PINKY.AMBUSH_OFFSET;
      return { x: tx, y: ty };
    }

    case GHOST_PERSONALITY.INKY: {
      // Inky uses a vector from Blinky through a point 2 ahead of Pac-Man
      const blinky = ghosts.find((g) => g.personality === GHOST_PERSONALITY.BLINKY) || ghosts[0];
      const ahead2X = pacman.x + pacman.dir.x * 2;
      const ahead2Y = pacman.y + pacman.dir.y * 2;
      return {
        x: ahead2X + (ahead2X - blinky.x),
        y: ahead2Y + (ahead2Y - blinky.y),
      };
    }

    case GHOST_PERSONALITY.CLYDE: {
      // Clyde chases when far, scatters when close
      const dx = pacman.x - ghost.x;
      const dy = pacman.y - ghost.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > CLYDE.CHASE_DISTANCE) {
        return { x: pacman.x, y: pacman.y };
      }
      return scatterTargets[personality] || { x: 0, y: 0 };
    }

    default:
      return { x: pacman.x, y: pacman.y };
  }
}

/**
 * Move a ghost one step toward its target using BFS.
 *
 * @param {object} ghost - Ghost state.
 * @param {{x:number,y:number}} target - Target position.
 * @param {Set<string>} walls - Wall positions.
 * @param {number} width - Maze width.
 * @param {number} height - Maze height.
 * @returns {object} New ghost state with updated position and direction.
 */
export function moveGhost(ghost, target, walls, width, height) {
  const nextDir = bfsNextDirection(
    walls,
    { x: ghost.x, y: ghost.y },
    target,
    width,
    height,
    ghost.dir,
  );

  if (nextDir === DIRECTION.NONE) {
    return { ...ghost };
  }

  return {
    ...ghost,
    x: ghost.x + nextDir.x,
    y: ghost.y + nextDir.y,
    dir: nextDir,
  };
}

/**
 * Choose a random valid direction for a frightened ghost.
 *
 * @param {Set<string>} walls
 * @param {number} x - Ghost x position.
 * @param {number} y - Ghost y position.
 * @param {number} width
 * @param {number} height
 * @param {{x:number,y:number}} currentDir
 * @returns {{x:number,y:number}} Random valid direction.
 */
export function getRandomDirection(walls, x, y, width, height, currentDir) {
  const reverse = { x: -currentDir.x, y: -currentDir.y };
  const allDirs = [DIRECTION.UP, DIRECTION.LEFT, DIRECTION.DOWN, DIRECTION.RIGHT];
  const validDirs = allDirs.filter((d) => {
    if (d.x === reverse.x && d.y === reverse.y) {
      return false;
    }
    const nx = x + d.x;
    const ny = y + d.y;
    return nx >= 0 && nx < width && ny >= 0 && ny < height && !isWall(walls, nx, ny);
  });

  if (validDirs.length === 0) {
    return currentDir;
  }

  return validDirs[Math.floor(Math.random() * validDirs.length)];
}

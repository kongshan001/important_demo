/**
 * @fileoverview Core game state management and collision detection for Pac-Man.
 * All functions are pure and have zero DOM dependency.
 * State is represented as plain objects and returned as new copies (immutable pattern).
 */

import { CELL, DIRECTION, SCORE, LIVES, GHOST_MODE, GHOST_NAMES, ANIM } from '../config.js';
import { isWall } from './maze.js';

/**
 * Create the initial game state from parsed maze data.
 *
 * @param {{ walls: Set<string>, dots: Set<string>, powerPellets: Set<string>,
 *           playerStart: {x:number,y:number}, ghostStarts: {x:number,y:number}[],
 *           width: number, height: number, ghostHouse: object }} maze
 * @param {number} level - Current level number (1-based).
 * @returns {{ pacman: object, ghosts: object[], dots: Set<string>,
 *             powerPellets: Set<string>, score: number, lives: number,
 *             level: number, walls: Set<string>, mazeWidth: number,
 *             mazeHeight: number, ghostHouse: object, ghostEatCount: number,
 *             frightenedTimer: number, modeTimer: number, currentGhostMode: string }}
 */
export function createInitialState(maze, level) {
  const pacman = {
    x: maze.playerStart.x,
    y: maze.playerStart.y,
    dir: DIRECTION.NONE,
    nextDir: DIRECTION.NONE,
  };

  const ghosts = maze.ghostStarts.map((pos, i) => ({
    x: pos.x,
    y: pos.y,
    dir: DIRECTION.UP,
    personality: GHOST_NAMES[i % GHOST_NAMES.length],
    mode: i === 0 ? GHOST_MODE.CHASE : GHOST_MODE.IN_HOUSE,
    scatterTarget: { x: 0, y: 0 },
    frightenedTimer: 0,
    inHouseDelay: i * ANIM.GHOST_LEAVE_HOUSE_DELAY,
    startX: pos.x,
    startY: pos.y,
  }));

  return {
    pacman,
    ghosts,
    dots: new Set(maze.dots),
    powerPellets: new Set(maze.powerPellets),
    score: 0,
    lives: LIVES.INITIAL,
    level,
    walls: maze.walls,
    mazeWidth: maze.width,
    mazeHeight: maze.height,
    ghostHouse: maze.ghostHouse,
    ghostEatCount: 0,
    frightenedTimer: 0,
    modeTimer: 0,
    currentGhostMode: GHOST_MODE.SCATTER,
  };
}

/**
 * Get the list of valid movement directions from a given position.
 * A direction is valid if the adjacent cell is not a wall and within bounds.
 *
 * @param {Set<string>} walls - Wall position set.
 * @param {number} x - Current x position.
 * @param {number} y - Current y position.
 * @param {number} width - Maze width.
 * @param {number} height - Maze height.
 * @returns {{x:number,y:number}[]} Array of valid direction vectors.
 */
export function getValidDirections(walls, x, y, width, height) {
  const directions = [DIRECTION.UP, DIRECTION.DOWN, DIRECTION.LEFT, DIRECTION.RIGHT];
  return directions.filter((d) => {
    const nx = x + d.x;
    const ny = y + d.y;
    if (nx < 0 || nx >= width || ny < 0 || ny >= height) {
      return false;
    }
    return !isWall(walls, nx, ny);
  });
}

/**
 * Try to move Pac-Man in the given direction.
 * Returns a new state if movement succeeds, or null if blocked by a wall.
 *
 * @param {object} state - Current game state.
 * @param {{x:number,y:number}} direction - Desired movement direction.
 * @returns {object|null} New state with updated position, or null if wall.
 */
export function movePacman(state, direction) {
  const nx = state.pacman.x + direction.x;
  const ny = state.pacman.y + direction.y;

  if (nx < 0 || nx >= state.mazeWidth || ny < 0 || ny >= state.mazeHeight) {
    return null;
  }
  if (isWall(state.walls, nx, ny)) {
    return null;
  }

  return {
    ...state,
    pacman: {
      ...state.pacman,
      x: nx,
      y: ny,
      dir: direction,
    },
  };
}

/**
 * Check and collect a dot at Pac-Man's current position.
 * Returns a new state with updated dots set and score, or the original state
 * if no dot was present.
 *
 * @param {object} state - Current game state.
 * @returns {{ state: object, collected: boolean, type: string|null }}
 */
export function collectDot(state) {
  const key = `${state.pacman.x},${state.pacman.y}`;
  const collected = state.dots.has(key);

  if (!collected) {
    return { state, collected: false, type: null };
  }

  const newDots = new Set(state.dots);
  newDots.delete(key);

  return {
    state: {
      ...state,
      dots: newDots,
      score: state.score + SCORE.DOT,
    },
    collected: true,
    type: CELL.DOT,
  };
}

/**
 * Check and collect a power pellet at Pac-Man's position.
 * Returns updated state with frightened timer activated if pellet was collected.
 *
 * @param {object} state - Current game state.
 * @param {number} duration - Frightened mode duration in ms.
 * @returns {{ state: object, collected: boolean, type: string|null }}
 */
export function collectPowerPellet(state, duration) {
  const key = `${state.pacman.x},${state.pacman.y}`;
  const collected = state.powerPellets.has(key);

  if (!collected) {
    return { state, collected: false, type: null };
  }

  const newPellets = new Set(state.powerPellets);
  newPellets.delete(key);

  const newGhosts = state.ghosts.map((g) => {
    if (g.mode !== GHOST_MODE.IN_HOUSE && g.mode !== GHOST_MODE.EATEN) {
      return { ...g, mode: GHOST_MODE.FRIGHTENED, frightenedTimer: duration };
    }
    return { ...g };
  });

  return {
    state: {
      ...state,
      powerPellets: newPellets,
      score: state.score + SCORE.POWER_PELLET,
      ghosts: newGhosts,
      frightenedTimer: duration,
      ghostEatCount: 0,
    },
    collected: true,
    type: CELL.POWER_PELLET,
  };
}

/**
 * Check collision between Pac-Man and any ghost.
 *
 * @param {object} state - Current game state.
 * @returns {{ hit: boolean, ghostIndex: number, ghostMode: string }}
 */
export function checkGhostCollision(state) {
  for (let i = 0; i < state.ghosts.length; i++) {
    const ghost = state.ghosts[i];
    if (ghost.x === state.pacman.x && ghost.y === state.pacman.y) {
      return { hit: true, ghostIndex: i, ghostMode: ghost.mode };
    }
  }
  return { hit: false, ghostIndex: -1, ghostMode: '' };
}

/**
 * Handle Pac-Man death: reduce lives by one.
 *
 * @param {object} state - Current game state.
 * @returns {object} New state with reduced lives.
 */
export function pacmanDeath(state) {
  return {
    ...state,
    lives: Math.max(LIVES.MIN, state.lives - 1),
  };
}

/**
 * Reset Pac-Man and ghosts to starting positions after death.
 *
 * @param {object} state - Current game state.
 * @param {{x:number,y:number}} playerStart - Player start position.
 * @param {{x:number,y:number}[]} ghostStarts - Ghost start positions.
 * @returns {object} New state with reset positions.
 */
export function resetPositions(state, playerStart, ghostStarts) {
  const resetGhosts = state.ghosts.map((g, i) => {
    const start = ghostStarts[i % ghostStarts.length];
    return {
      ...g,
      x: start.x,
      y: start.y,
      dir: DIRECTION.UP,
      mode: i === 0 ? GHOST_MODE.CHASE : GHOST_MODE.IN_HOUSE,
      frightenedTimer: 0,
      inHouseDelay: i * ANIM.GHOST_LEAVE_HOUSE_DELAY,
    };
  });

  return {
    ...state,
    pacman: {
      x: playerStart.x,
      y: playerStart.y,
      dir: DIRECTION.NONE,
      nextDir: DIRECTION.NONE,
    },
    ghosts: resetGhosts,
    frightenedTimer: 0,
    ghostEatCount: 0,
  };
}

/**
 * Eat a ghost: update ghost to EATEN mode and award score.
 *
 * @param {object} state - Current game state.
 * @param {number} ghostIndex - Index of the eaten ghost.
 * @returns {{ state: object, scoreGained: number }}
 */
export function eatGhost(state, ghostIndex) {
  const eatCount = state.ghostEatCount;
  const multiplier = Math.min(eatCount, 3);
  let scoreGained = SCORE.GHOST_BASE;
  for (let i = 0; i < multiplier; i++) {
    scoreGained *= SCORE.GHOST_MULTIPLIER;
  }

  const newGhosts = state.ghosts.map((g, i) => {
    if (i === ghostIndex) {
      return { ...g, mode: GHOST_MODE.EATEN, frightenedTimer: 0 };
    }
    return { ...g };
  });

  return {
    state: {
      ...state,
      ghosts: newGhosts,
      score: state.score + scoreGained,
      ghostEatCount: eatCount + 1,
    },
    scoreGained,
  };
}

/**
 * Check if all dots and power pellets have been collected (level complete).
 *
 * @param {object} state - Current game state.
 * @returns {boolean}
 */
export function isLevelComplete(state) {
  return state.dots.size === 0 && state.powerPellets.size === 0;
}

/**
 * Check if the game is over (no lives remaining).
 *
 * @param {object} state - Current game state.
 * @returns {boolean}
 */
export function isGameOver(state) {
  return state.lives <= LIVES.MIN;
}

/**
 * Count total remaining collectibles (dots + power pellets).
 *
 * @param {object} state - Current game state.
 * @returns {number}
 */
export function remainingDots(state) {
  return state.dots.size + state.powerPellets.size;
}

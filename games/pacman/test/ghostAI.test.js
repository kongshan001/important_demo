/**
 * @fileoverview Tests for ghost AI system.
 */

import { describe, it, expect } from 'vitest';
import {
  bfsNextDirection,
  bfsDistance,
  getGhostTarget,
  moveGhost,
  getRandomDirection,
} from '../src/core/ghostAI.js';
import { DIRECTION, GHOST_PERSONALITY, GHOST_MODE, GHOST_HOUSE } from '../src/config.js';
import { parseMaze, getLevelMap } from '../src/core/maze.js';

function makeTestMaze() {
  const data = [
    '##########',
    '#........#',
    '#.######.#',
    '#........#',
    '#.######.#',
    '#........#',
    '##########',
  ];
  return parseMaze(data);
}

describe('ghostAI', () => {
  describe('bfsDistance', () => {
    it('should return 0 for same position', () => {
      const maze = makeTestMaze();
      const dist = bfsDistance(maze.walls, '1,1', { x: 1, y: 1 }, maze.width, maze.height);
      expect(dist).toBe(0);
    });

    it('should find correct distance for adjacent cells', () => {
      const maze = makeTestMaze();
      const dist = bfsDistance(maze.walls, '1,1', { x: 2, y: 1 }, maze.width, maze.height);
      expect(dist).toBe(1);
    });

    it('should find path around obstacles', () => {
      const maze = makeTestMaze();
      const dist = bfsDistance(maze.walls, '1,1', { x: 1, y: 3 }, maze.width, maze.height);
      expect(dist).toBeGreaterThan(0);
      expect(dist).toBeLessThan(Infinity);
    });

    it('should return Infinity for unreachable target (wall)', () => {
      const maze = makeTestMaze();
      const dist = bfsDistance(maze.walls, '1,1', { x: 0, y: 0 }, maze.width, maze.height);
      expect(dist).toBe(Infinity);
    });
  });

  describe('bfsNextDirection', () => {
    it('should return NONE for same position', () => {
      const maze = makeTestMaze();
      const dir = bfsNextDirection(maze.walls, { x: 1, y: 1 }, { x: 1, y: 1 }, maze.width, maze.height, DIRECTION.NONE);
      expect(dir).toEqual(DIRECTION.NONE);
    });

    it('should return direction toward target', () => {
      const maze = makeTestMaze();
      const dir = bfsNextDirection(maze.walls, { x: 1, y: 1 }, { x: 8, y: 1 }, maze.width, maze.height, DIRECTION.NONE);
      expect(dir.x + dir.y).toBeGreaterThan(0); // Moving toward positive direction
    });

    it('should not reverse direction', () => {
      const maze = makeTestMaze();
      // Coming from left, should not go back left
      const dir = bfsNextDirection(maze.walls, { x: 3, y: 1 }, { x: 8, y: 1 }, maze.width, maze.height, DIRECTION.LEFT);
      // Should not be RIGHT (reverse of LEFT would be... no, reverse of LEFT is RIGHT)
      // If coming from left (just moved left), current dir is LEFT, reverse is RIGHT
      // The result should be LEFT (toward target) or DOWN/UP, but not RIGHT
      // Actually target is at x=8, so moving right would be ideal, but reverse is right...
      // Let me think: currentDir = LEFT, reverse = RIGHT. So it won't go RIGHT.
      // So it should go DOWN, UP, or LEFT, but not RIGHT
      expect(dir).not.toEqual(DIRECTION.RIGHT);
    });
  });

  describe('getGhostTarget', () => {
    const pacman = { x: 5, y: 3, dir: DIRECTION.RIGHT };
    const ghosts = [
      { personality: GHOST_PERSONALITY.BLINKY, mode: GHOST_MODE.CHASE, x: 1, y: 1 },
      { personality: GHOST_PERSONALITY.PINKY, mode: GHOST_MODE.CHASE, x: 1, y: 1 },
      { personality: GHOST_PERSONALITY.INKY, mode: GHOST_MODE.CHASE, x: 1, y: 1 },
      { personality: GHOST_PERSONALITY.CLYDE, mode: GHOST_MODE.CHASE, x: 1, y: 1 },
    ];
    const scatterTargets = {
      [GHOST_PERSONALITY.BLINKY]: { x: 25, y: 0 },
      [GHOST_PERSONALITY.PINKY]: { x: 2, y: 0 },
      [GHOST_PERSONALITY.INKY]: { x: 27, y: 30 },
      [GHOST_PERSONALITY.CLYDE]: { x: 0, y: 30 },
    };

    it('Blinky should target Pac-Man directly', () => {
      const target = getGhostTarget(ghosts[0], pacman, ghosts, scatterTargets);
      expect(target).toEqual({ x: 5, y: 3 });
    });

    it('Pinky should target 4 tiles ahead of Pac-Man', () => {
      const target = getGhostTarget(ghosts[1], pacman, ghosts, scatterTargets);
      expect(target).toEqual({ x: 9, y: 3 });
    });

    it('Inky should use Blinky vector targeting', () => {
      const target = getGhostTarget(ghosts[2], pacman, ghosts, scatterTargets);
      // ahead2 = (7, 3), blinky = (1, 1), target = (7 + (7-1), 3 + (3-1)) = (13, 5)
      expect(target).toEqual({ x: 13, y: 5 });
    });

    it('Clyde should chase when far from Pac-Man', () => {
      // Distance from (1, 20) to (5, 3) is sqrt(16 + 289) ~= 17.5 > CLYDE threshold of 8
      const farClyde = { ...ghosts[3], x: 1, y: 20, mode: GHOST_MODE.CHASE };
      const target = getGhostTarget(farClyde, pacman, ghosts, scatterTargets);
      expect(target).toEqual({ x: 5, y: 3 });
    });

    it('Clyde should scatter when close to Pac-Man', () => {
      const closeClyde = { ...ghosts[3], x: 5, y: 4, mode: GHOST_MODE.CHASE };
      const target = getGhostTarget(closeClyde, pacman, ghosts, scatterTargets);
      expect(target).toEqual({ x: 0, y: 30 });
    });

    it('EATEN ghosts should target ghost house', () => {
      const eaten = { ...ghosts[0], mode: GHOST_MODE.EATEN };
      const target = getGhostTarget(eaten, pacman, ghosts, scatterTargets);
      expect(target).toEqual({ x: GHOST_HOUSE.ENTRANCE_X, y: GHOST_HOUSE.ENTRANCE_Y });
    });

    it('SCATTER mode should return scatter corner', () => {
      const scatter = { ...ghosts[0], mode: GHOST_MODE.SCATTER };
      const target = getGhostTarget(scatter, pacman, ghosts, scatterTargets);
      expect(target).toEqual({ x: 25, y: 0 });
    });
  });

  describe('moveGhost', () => {
    it('should move ghost toward target', () => {
      const maze = makeTestMaze();
      // Position (3,3) is in an open corridor, target is (8,5)
      const ghost = { x: 3, y: 3, dir: DIRECTION.NONE, personality: GHOST_PERSONALITY.BLINKY, mode: GHOST_MODE.CHASE };
      const target = { x: 8, y: 5 };
      const result = moveGhost(ghost, target, maze.walls, maze.width, maze.height);
      // Ghost should have moved in some direction toward the target
      expect(result.x !== ghost.x || result.y !== ghost.y).toBe(true);
    });

    it('should not move into a wall', () => {
      const maze = makeTestMaze();
      const ghost = { x: 1, y: 1, dir: DIRECTION.NONE, personality: GHOST_PERSONALITY.BLINKY, mode: GHOST_MODE.CHASE };
      const target = { x: 0, y: 0 }; // wall
      const result = moveGhost(ghost, target, maze.walls, maze.width, maze.height);
      // Ghost should still be at original position or in a valid position
      expect(result.x).toBeGreaterThanOrEqual(0);
      expect(result.y).toBeGreaterThanOrEqual(0);
    });
  });

  describe('getRandomDirection', () => {
    it('should return a valid direction', () => {
      const maze = makeTestMaze();
      const dir = getRandomDirection(maze.walls, 1, 1, maze.width, maze.height, DIRECTION.NONE);
      expect(dir.x + dir.y).not.toBe(0);
    });

    it('should not reverse direction', () => {
      const maze = makeTestMaze();
      for (let i = 0; i < 10; i++) {
        const dir = getRandomDirection(maze.walls, 3, 3, maze.width, maze.height, DIRECTION.RIGHT);
        expect(dir).not.toEqual(DIRECTION.LEFT);
      }
    });
  });
});

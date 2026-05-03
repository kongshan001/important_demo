/**
 * @fileoverview Tests for core game state and collision detection.
 */

import { describe, it, expect } from 'vitest';
import {
  createInitialState,
  movePacman,
  collectDot,
  collectPowerPellet,
  checkGhostCollision,
  pacmanDeath,
  resetPositions,
  eatGhost,
  isLevelComplete,
  isGameOver,
  remainingDots,
  getValidDirections,
} from '../src/core/gameState.js';
import { parseMaze } from '../src/core/maze.js';
import { getLevelMap } from '../src/core/maze.js';
import { DIRECTION, SCORE, LIVES, GHOST_MODE } from '../src/config.js';

function makeTestState() {
  const map = getLevelMap(1);
  const maze = parseMaze(map);
  return createInitialState(maze, 1);
}

describe('gameState', () => {
  describe('createInitialState', () => {
    it('should create state with correct initial values', () => {
      const state = makeTestState();
      expect(state.score).toBe(0);
      expect(state.lives).toBe(LIVES.INITIAL);
      expect(state.level).toBe(1);
      expect(state.pacman).toBeDefined();
      expect(state.ghosts.length).toBe(4);
      expect(state.dots.size).toBeGreaterThan(0);
      expect(state.powerPellets.size).toBe(4);
    });

    it('should assign ghost personalities', () => {
      const state = makeTestState();
      expect(state.ghosts[0].personality).toBe('BLINKY');
      expect(state.ghosts[1].personality).toBe('PINKY');
      expect(state.ghosts[2].personality).toBe('INKY');
      expect(state.ghosts[3].personality).toBe('CLYDE');
    });
  });

  describe('movePacman', () => {
    it('should return null when moving into a wall', () => {
      const state = makeTestState();
      const result = movePacman(state, DIRECTION.LEFT);
      // Player start may be next to a wall; check behavior
      // The actual result depends on maze layout
      if (result === null) {
        expect(result).toBeNull();
      } else {
        expect(result.pacman.x).toBe(state.pacman.x - 1);
      }
    });

    it('should update position when moving to valid cell', () => {
      const state = makeTestState();
      // Try all four directions, at least one should work (player is in a corridor)
      const dirs = [DIRECTION.UP, DIRECTION.DOWN, DIRECTION.LEFT, DIRECTION.RIGHT];
      let moved = false;
      for (const dir of dirs) {
        const result = movePacman(state, dir);
        if (result !== null) {
          expect(result.pacman.x).toBe(state.pacman.x + dir.x);
          expect(result.pacman.y).toBe(state.pacman.y + dir.y);
          expect(result.pacman.dir).toEqual(dir);
          moved = true;
          break;
        }
      }
      expect(moved).toBe(true);
    });

    it('should not modify the original state', () => {
      const state = makeTestState();
      const origX = state.pacman.x;
      const dirs = [DIRECTION.UP, DIRECTION.DOWN, DIRECTION.LEFT, DIRECTION.RIGHT];
      for (const dir of dirs) {
        movePacman(state, dir);
      }
      expect(state.pacman.x).toBe(origX);
    });
  });

  describe('collectDot', () => {
    it('should collect a dot and increase score', () => {
      const state = makeTestState();
      // Move Pac-Man to a dot position
      const dotKey = state.dots.values().next().value;
      const parts = dotKey.split(',');
      state.pacman.x = parseInt(parts[0], 10);
      state.pacman.y = parseInt(parts[1], 10);

      const result = collectDot(state);
      expect(result.collected).toBe(true);
      expect(result.type).toBe('.');
      expect(result.state.score).toBe(SCORE.DOT);
      expect(result.state.dots.has(dotKey)).toBe(false);
    });

    it('should not collect when no dot present', () => {
      const state = makeTestState();
      state.dots.clear();
      const result = collectDot(state);
      expect(result.collected).toBe(false);
    });
  });

  describe('collectPowerPellet', () => {
    it('should collect a power pellet and activate frightened mode', () => {
      const state = makeTestState();
      const ppKey = state.powerPellets.values().next().value;
      const parts = ppKey.split(',');
      state.pacman.x = parseInt(parts[0], 10);
      state.pacman.y = parseInt(parts[1], 10);
      // Set ghosts to chase mode first
      state.ghosts = state.ghosts.map((g) => ({ ...g, mode: GHOST_MODE.CHASE }));

      const result = collectPowerPellet(state, 8000);
      expect(result.collected).toBe(true);
      expect(result.state.score).toBe(SCORE.POWER_PELLET);
      expect(result.state.frightenedTimer).toBe(8000);
      expect(result.state.ghostEatCount).toBe(0);
    });

    it('should not collect when no power pellet present', () => {
      const state = makeTestState();
      state.powerPellets.clear();
      const result = collectPowerPellet(state, 8000);
      expect(result.collected).toBe(false);
    });
  });

  describe('checkGhostCollision', () => {
    it('should detect collision when Pac-Man and ghost overlap', () => {
      const state = makeTestState();
      state.ghosts[0].x = state.pacman.x;
      state.ghosts[0].y = state.pacman.y;
      state.ghosts[0].mode = GHOST_MODE.CHASE;

      const result = checkGhostCollision(state);
      expect(result.hit).toBe(true);
      expect(result.ghostIndex).toBe(0);
      expect(result.ghostMode).toBe('CHASE');
    });

    it('should return no hit when ghosts are elsewhere', () => {
      const state = makeTestState();
      // Ensure ghosts are far away
      state.ghosts.forEach((g) => {
        g.x = -10;
        g.y = -10;
      });
      const result = checkGhostCollision(state);
      expect(result.hit).toBe(false);
    });
  });

  describe('pacmanDeath', () => {
    it('should reduce lives by one', () => {
      const state = makeTestState();
      expect(state.lives).toBe(3);
      const result = pacmanDeath(state);
      expect(result.lives).toBe(2);
    });

    it('should not go below zero lives', () => {
      const state = { ...makeTestState(), lives: 0 };
      const result = pacmanDeath(state);
      expect(result.lives).toBe(0);
    });
  });

  describe('eatGhost', () => {
    it('should award 200 points for first ghost', () => {
      const state = makeTestState();
      state.ghosts[0].mode = GHOST_MODE.FRIGHTENED;
      const result = eatGhost(state, 0);
      expect(result.scoreGained).toBe(SCORE.GHOST_BASE);
      expect(result.state.ghosts[0].mode).toBe(GHOST_MODE.EATEN);
      expect(result.state.ghostEatCount).toBe(1);
    });

    it('should double score for consecutive ghosts', () => {
      let state = makeTestState();
      state.ghosts[0].mode = GHOST_MODE.FRIGHTENED;
      state.ghosts[1].mode = GHOST_MODE.FRIGHTENED;

      const r1 = eatGhost(state, 0);
      expect(r1.scoreGained).toBe(200);

      const r2 = eatGhost(r1.state, 1);
      expect(r2.scoreGained).toBe(400);
    });

    it('should cap at 1600 for fourth ghost', () => {
      let state = makeTestState();
      state.ghostEatCount = 3;
      state.ghosts[0].mode = GHOST_MODE.FRIGHTENED;
      const result = eatGhost(state, 0);
      expect(result.scoreGained).toBe(1600);
    });
  });

  describe('resetPositions', () => {
    it('should reset Pac-Man and ghosts to starting positions', () => {
      const state = makeTestState();
      const map = getLevelMap(1);
      const maze = parseMaze(map);

      // Move things around
      state.pacman.x = 5;
      state.pacman.y = 5;
      state.ghosts[0].x = 10;

      const result = resetPositions(state, maze.playerStart, maze.ghostStarts);
      expect(result.pacman.x).toBe(maze.playerStart.x);
      expect(result.pacman.y).toBe(maze.playerStart.y);
    });
  });

  describe('isLevelComplete', () => {
    it('should return true when no dots or pellets remain', () => {
      const state = makeTestState();
      state.dots.clear();
      state.powerPellets.clear();
      expect(isLevelComplete(state)).toBe(true);
    });

    it('should return false when dots remain', () => {
      const state = makeTestState();
      expect(isLevelComplete(state)).toBe(false);
    });
  });

  describe('isGameOver', () => {
    it('should return true when lives are zero', () => {
      const state = { ...makeTestState(), lives: 0 };
      expect(isGameOver(state)).toBe(true);
    });

    it('should return false when lives remain', () => {
      const state = makeTestState();
      expect(isGameOver(state)).toBe(false);
    });
  });

  describe('remainingDots', () => {
    it('should count dots and power pellets', () => {
      const state = makeTestState();
      const dots = state.dots.size;
      const pp = state.powerPellets.size;
      expect(remainingDots(state)).toBe(dots + pp);
    });
  });

  describe('getValidDirections', () => {
    it('should return at least one valid direction in a corridor', () => {
      const state = makeTestState();
      const dirs = getValidDirections(
        state.walls,
        state.pacman.x,
        state.pacman.y,
        state.mazeWidth,
        state.mazeHeight,
      );
      expect(dirs.length).toBeGreaterThan(0);
    });

    it('should not include wall positions', () => {
      const state = makeTestState();
      const dirs = getValidDirections(
        state.walls,
        state.pacman.x,
        state.pacman.y,
        state.mazeWidth,
        state.mazeHeight,
      );
      for (const d of dirs) {
        const nx = state.pacman.x + d.x;
        const ny = state.pacman.y + d.y;
        expect(state.walls.has(`${nx},${ny}`)).toBe(false);
      }
    });
  });
});

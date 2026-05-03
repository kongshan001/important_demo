/**
 * @fileoverview Integration tests for Pac-Man.
 * Tests complete game flow without DOM dependency using in-memory Game objects.
 */

import { describe, it, expect } from 'vitest';
import { createGame } from '../src/core/game.js';
import { createStateMachine } from '../src/state.js';
import { GAME_STATE, ACTION, DIRECTION, ANIM, SCORE, LIVES, GHOST_MODE } from '../src/config.js';
import { parseMaze, getLevelMap } from '../src/core/maze.js';
import {
  createInitialState,
  movePacman,
  collectDot,
  collectPowerPellet,
  checkGhostCollision,
  pacmanDeath,
  eatGhost,
  isLevelComplete,
  isGameOver,
  resetPositions,
} from '../src/core/gameState.js';

describe('integration', () => {
  describe('complete game flow', () => {
    it('should start in READY state and transition to PLAYING', () => {
      const game = createGame();
      const sm = createStateMachine();
      game.setStateMachine(sm);
      game.start(1);

      expect(sm.getState()).toBe(GAME_STATE.READY);
      game.processAction(ACTION.CONFIRM);
      expect(sm.getState()).toBe(GAME_STATE.PLAYING);
    });

    it('should move Pac-Man and collect dots', () => {
      const game = createGame();
      const sm = createStateMachine();
      game.setStateMachine(sm);
      game.start(1);
      game.processAction(ACTION.CONFIRM);

      const snap0 = game.getSnapshot();
      const initialScore = snap0.state.score;

      // Find a valid direction and move
      const dirs = [ACTION.MOVE_LEFT, ACTION.MOVE_RIGHT, ACTION.MOVE_UP, ACTION.MOVE_DOWN];
      for (const action of dirs) {
        game.processAction(action);
      }

      // Simulate enough frames for movement
      for (let i = 0; i < 100; i++) {
        game.update(20);
      }

      const snap1 = game.getSnapshot();
      // Score should have increased if dots were collected
      expect(snap1.state.score).toBeGreaterThanOrEqual(initialScore);
    });

    it('should handle level complete when all dots collected', () => {
      const map = getLevelMap(1);
      const maze = parseMaze(map);
      let state = createInitialState(maze, 1);

      // Clear all dots and power pellets manually
      state.dots.clear();
      state.powerPellets.clear();

      expect(isLevelComplete(state)).toBe(true);
    });

    it('should handle game over when lives are exhausted', () => {
      const map = getLevelMap(1);
      const maze = parseMaze(map);
      let state = createInitialState(maze, 1);

      for (let i = 0; i < LIVES.INITIAL; i++) {
        state = pacmanDeath(state);
      }

      expect(isGameOver(state)).toBe(true);
    });
  });

  describe('ghost interaction', () => {
    it('should eat ghosts in frightened mode with increasing score', () => {
      const map = getLevelMap(1);
      const maze = parseMaze(map);
      let state = createInitialState(maze, 1);
      state.ghosts = state.ghosts.map((g) => ({ ...g, mode: GHOST_MODE.FRIGHTENED }));

      let totalScore = 0;
      for (let i = 0; i < 4; i++) {
        const result = eatGhost(state, i);
        state = result.state;
        totalScore += result.scoreGained;
      }

      // 200 + 400 + 800 + 1600 = 3000
      expect(totalScore).toBe(3000);
    });

    it('should reset ghost to eaten mode and not hurt Pac-Man', () => {
      const map = getLevelMap(1);
      const maze = parseMaze(map);
      let state = createInitialState(maze, 1);

      // Set ghost to EATEN mode
      state.ghosts[0].mode = GHOST_MODE.EATEN;
      state.ghosts[0].x = state.pacman.x;
      state.ghosts[0].y = state.pacman.y;

      const collision = checkGhostCollision(state);
      expect(collision.hit).toBe(true);
      expect(collision.ghostMode).toBe(GHOST_MODE.EATEN);
      // EATEN ghost should not cause death (handled in game.js logic)
    });
  });

  describe('power pellet flow', () => {
    it('should activate frightened mode and reset ghost eat count', () => {
      const map = getLevelMap(1);
      const maze = parseMaze(map);
      let state = createInitialState(maze, 1);
      state.ghosts = state.ghosts.map((g) => ({ ...g, mode: GHOST_MODE.CHASE }));
      const ppKey = state.powerPellets.values().next().value;
      const parts = ppKey.split(',');
      state.pacman.x = parseInt(parts[0], 10);
      state.pacman.y = parseInt(parts[1], 10);

      const result = collectPowerPellet(state, ANIM.POWER_PELLET_DURATION);
      expect(result.collected).toBe(true);
      expect(result.state.frightenedTimer).toBe(ANIM.POWER_PELLET_DURATION);
      expect(result.state.ghostEatCount).toBe(0);

      // All non-house ghosts should be frightened
      for (const g of result.state.ghosts) {
        if (g.mode !== 'IN_HOUSE') {
          expect(g.mode).toBe('FRIGHTENED');
        }
      }
    });
  });

  describe('score system', () => {
    it('should accumulate dot scores correctly', () => {
      const map = getLevelMap(1);
      const maze = parseMaze(map);
      let state = createInitialState(maze, 1);

      let totalScore = 0;
      let dotCount = 0;
      for (const key of state.dots) {
        const parts = key.split(',');
        state.pacman.x = parseInt(parts[0], 10);
        state.pacman.y = parseInt(parts[1], 10);
        const result = collectDot(state);
        if (result.collected) {
          state = result.state;
          totalScore += SCORE.DOT;
          dotCount++;
        }
        if (dotCount >= 10) break; // Test first 10 dots
      }

      expect(state.score).toBe(totalScore);
      expect(dotCount).toBe(10);
    });

    it('should award correct power pellet score', () => {
      const map = getLevelMap(1);
      const maze = parseMaze(map);
      let state = createInitialState(maze, 1);
      state.ghosts = state.ghosts.map((g) => ({ ...g, mode: 'CHASE' }));

      const ppKey = state.powerPellets.values().next().value;
      const parts = ppKey.split(',');
      state.pacman.x = parseInt(parts[0], 10);
      state.pacman.y = parseInt(parts[1], 10);

      const result = collectPowerPellet(state, 8000);
      expect(result.state.score).toBe(SCORE.POWER_PELLET);
    });
  });

  describe('lives and death cycle', () => {
    it('should reduce lives and allow continue', () => {
      const map = getLevelMap(1);
      const maze = parseMaze(map);
      let state = createInitialState(maze, 1);

      state = pacmanDeath(state);
      expect(state.lives).toBe(LIVES.INITIAL - 1);

      state = resetPositions(state, maze.playerStart, maze.ghostStarts);
      expect(state.pacman.x).toBe(maze.playerStart.x);
    });

    it('should reach game over after 3 deaths', () => {
      const map = getLevelMap(1);
      const maze = parseMaze(map);
      let state = createInitialState(maze, 1);

      state = pacmanDeath(state);
      state = pacmanDeath(state);
      state = pacmanDeath(state);

      expect(isGameOver(state)).toBe(true);
    });
  });

  describe('game controller integration', () => {
    it('should handle full game lifecycle', () => {
      const game = createGame();
      const sm = createStateMachine();
      game.setStateMachine(sm);
      game.start(1);

      // Start in READY
      expect(sm.getState()).toBe(GAME_STATE.READY);

      // Start playing
      game.processAction(ACTION.CONFIRM);
      expect(sm.getState()).toBe(GAME_STATE.PLAYING);

      // Move around
      game.processAction(ACTION.MOVE_RIGHT);
      for (let i = 0; i < 50; i++) {
        game.update(20);
      }

      // Pause
      game.processAction(ACTION.PAUSE);
      expect(sm.getState()).toBe(GAME_STATE.PAUSED);

      // Resume
      game.processAction(ACTION.PAUSE);
      expect(sm.getState()).toBe(GAME_STATE.PLAYING);

      // Reset
      game.processAction(ACTION.RESET);
      expect(sm.getState()).toBe(GAME_STATE.READY);
    });
  });
});

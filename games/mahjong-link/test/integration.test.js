import { describe, it, expect } from 'vitest';
import { createGame } from '../src/core/game.js';
import { GAME_STATE, ACTION, LEVELS, SCORE, RULE } from '../src/config.js';
import { findPath, hasValidMove } from '../src/core/pathfinder.js';
import { generateGrid, ensureSolvable, shuffleGrid } from '../src/core/grid.js';

describe('Integration Tests', () => {
  describe('complete game flow', () => {
    it('should go through start -> play -> reset cycle', () => {
      const game = createGame();
      expect(game.getGameState()).toBe(GAME_STATE.READY);

      game.processAction(ACTION.START);
      expect(game.getGameState()).toBe(GAME_STATE.PLAYING);

      const snap = game.getGameSnapshot();
      expect(snap).not.toBeNull();
      expect(snap.level).toBe(1);
      expect(snap.score).toBe(0);

      game.processAction(ACTION.RESET);
      expect(game.getGameState()).toBe(GAME_STATE.READY);
    });

    it('should handle start -> pause -> resume cycle', () => {
      const game = createGame();
      game.processAction(ACTION.START);
      expect(game.getGameState()).toBe(GAME_STATE.PLAYING);

      game.processAction(ACTION.PAUSE);
      expect(game.getGameState()).toBe(GAME_STATE.PAUSED);

      game.processAction(ACTION.PAUSE);
      expect(game.getGameState()).toBe(GAME_STATE.PLAYING);
    });
  });

  describe('path detection integration', () => {
    it('should detect straight path in generated grid', () => {
      // Manually create a grid with a known straight path
      const grid = [
        [1, 0, 0, 1],
      ];
      const path = findPath(grid, { row: 0, col: 0 }, { row: 0, col: 3 });
      expect(path).not.toBeNull();
      expect(path).toHaveLength(2);
    });

    it('should detect one-turn path', () => {
      const grid = [
        [1, 0, 0],
        [0, 0, 0],
        [0, 0, 1],
      ];
      const path = findPath(grid, { row: 0, col: 0 }, { row: 2, col: 2 });
      expect(path).not.toBeNull();
      expect(path.length).toBeGreaterThanOrEqual(3);
    });

    it('should detect two-turn path', () => {
      const grid = [
        [1, 0, 2, 0, 0],
        [0, 0, 2, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 1],
      ];
      const path = findPath(grid, { row: 0, col: 0 }, { row: 3, col: 4 });
      expect(path).not.toBeNull();
      expect(path.length).toBeGreaterThanOrEqual(3);
    });

    it('should detect edge wrapping paths', () => {
      // Tiles blocked in the row, must go through virtual border
      const grid = [
        [1, 2, 3, 1],
      ];
      const path = findPath(grid, { row: 0, col: 0 }, { row: 0, col: 3 });
      // Direct path blocked by 2 and 3, but can go via row=-1 (virtual)
      expect(path).not.toBeNull();
    });
  });

  describe('grid generation integration', () => {
    it('should generate solvable grids for all levels', () => {
      for (const level of LEVELS) {
        const grid = generateGrid(level.rows, level.cols, level.patternCount);
        const solvable = ensureSolvable(grid, hasValidMove);
        expect(hasValidMove(solvable)).toBe(true);
      }
    });

    it('should shuffle to produce solvable grids', () => {
      const grid = generateGrid(4, 6, 6);
      const shuffled = shuffleGrid(grid, hasValidMove);
      expect(hasValidMove(shuffled)).toBe(true);
    });
  });

  describe('hint functionality', () => {
    it('should find valid hint pair', () => {
      const game = createGame();
      game.processAction(ACTION.START);
      game.processAction(ACTION.HINT);
      const snap = game.getGameSnapshot();
      // Should have used one hint
      expect(snap.hintsLeft).toBe(RULE.MAX_HINTS - 1);
    });

    it('should exhaust hints', () => {
      const game = createGame();
      game.processAction(ACTION.START);
      for (let i = 0; i < RULE.MAX_HINTS + 1; i++) {
        game.processAction(ACTION.HINT);
      }
      const snap = game.getGameSnapshot();
      expect(snap.hintsLeft).toBe(0);
    });
  });

  describe('shuffle functionality', () => {
    it('should shuffle and decrement count', () => {
      const game = createGame();
      game.processAction(ACTION.START);
      game.processAction(ACTION.SHUFFLE);
      const snap = game.getGameSnapshot();
      expect(snap.shufflesLeft).toBe(RULE.MAX_SHUFFLES - 1);
    });

    it('should exhaust shuffles', () => {
      const game = createGame();
      game.processAction(ACTION.START);
      for (let i = 0; i < RULE.MAX_SHUFFLES + 1; i++) {
        game.processAction(ACTION.SHUFFLE);
      }
      const snap = game.getGameSnapshot();
      expect(snap.shufflesLeft).toBe(0);
    });
  });

  describe('timer validation', () => {
    it('should count down and trigger game over', () => {
      const game = createGame();
      game.processAction(ACTION.START);
      const timeBefore = game.getGameSnapshot().timeLeft;
      game.update(1000);
      const timeAfter = game.getGameSnapshot().timeLeft;
      expect(timeAfter).toBeLessThan(timeBefore);
    });

    it('should reach game over after enough time', () => {
      const game = createGame();
      game.processAction(ACTION.START);
      // Simulate many frames
      for (let i = 0; i < 3000; i++) {
        game.update(100);
        if (game.getGameState() === GAME_STATE.GAME_OVER) break;
      }
      expect(game.getGameState()).toBe(GAME_STATE.GAME_OVER);
    });
  });

  describe('level progression', () => {
    it('should increase grid size with level', () => {
      const game = createGame();
      game.startLevel(1);
      const s1 = game.getGameSnapshot();
      game.startLevel(2);
      const s2 = game.getGameSnapshot();
      expect(s2.rows).toBeGreaterThanOrEqual(s1.rows);
      expect(s2.cols).toBeGreaterThanOrEqual(s1.cols);
    });

    it('should have more pattern types in higher levels', () => {
      const game = createGame();
      game.startLevel(1);
      const s1 = game.getGameSnapshot();
      game.startLevel(3);
      const s3 = game.getGameSnapshot();
      expect(s3.patternCount).toBeGreaterThanOrEqual(s1.patternCount);
    });
  });
});

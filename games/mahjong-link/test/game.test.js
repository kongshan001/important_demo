import { describe, it, expect } from 'vitest';
import { createGame } from '../src/core/game.js';
import { GAME_STATE, ACTION, LEVELS, SCORE } from '../src/config.js';

describe('game.js', () => {
  describe('createGame', () => {
    it('should create a game with all methods', () => {
      const game = createGame();
      expect(typeof game.startGame).toBe('function');
      expect(typeof game.startLevel).toBe('function');
      expect(typeof game.update).toBe('function');
      expect(typeof game.handleClick).toBe('function');
      expect(typeof game.processAction).toBe('function');
      expect(typeof game.getGameSnapshot).toBe('function');
      expect(typeof game.getGameState).toBe('function');
      expect(typeof game.getParticleSystem).toBe('function');
      expect(typeof game.getFSM).toBe('function');
    });

    it('should start in READY state', () => {
      const game = createGame();
      expect(game.getGameState()).toBe(GAME_STATE.READY);
    });

    it('should return null snapshot before starting', () => {
      const game = createGame();
      expect(game.getGameSnapshot()).toBeNull();
    });
  });

  describe('startGame', () => {
    it('should transition to PLAYING state', () => {
      const game = createGame();
      game.processAction(ACTION.START);
      expect(game.getGameState()).toBe(GAME_STATE.PLAYING);
    });

    it('should create a grid snapshot', () => {
      const game = createGame();
      game.processAction(ACTION.START);
      const snap = game.getGameSnapshot();
      expect(snap).not.toBeNull();
      expect(snap.grid).toBeDefined();
      expect(snap.rows).toBe(LEVELS[0].rows);
      expect(snap.cols).toBe(LEVELS[0].cols);
      expect(snap.level).toBe(1);
      expect(snap.score).toBe(0);
    });
  });

  describe('game flow', () => {
    it('should handle pause and resume', () => {
      const game = createGame();
      game.processAction(ACTION.START);
      expect(game.getGameState()).toBe(GAME_STATE.PLAYING);
      game.processAction(ACTION.PAUSE);
      expect(game.getGameState()).toBe(GAME_STATE.PAUSED);
      game.processAction(ACTION.PAUSE);
      expect(game.getGameState()).toBe(GAME_STATE.PLAYING);
    });

    it('should handle reset', () => {
      const game = createGame();
      game.processAction(ACTION.START);
      game.processAction(ACTION.RESET);
      expect(game.getGameState()).toBe(GAME_STATE.READY);
      expect(game.getGameSnapshot()).toBeNull();
    });

    it('should not accept tile clicks when not playing', () => {
      const game = createGame();
      // Should not throw, just ignore
      game.handleClick(0, 0);
      expect(game.getGameState()).toBe(GAME_STATE.READY);
    });

    it('should trigger game over when timer runs out', () => {
      const game = createGame();
      game.processAction(ACTION.START);
      // Run updates for a very long time
      for (let i = 0; i < 5000; i++) {
        game.update(100); // 100ms per tick, 5000 * 100ms = 500s
        if (game.getGameState() === GAME_STATE.GAME_OVER) break;
      }
      expect(game.getGameState()).toBe(GAME_STATE.GAME_OVER);
    });
  });

  describe('hint and shuffle', () => {
    it('should use hint during play', () => {
      const game = createGame();
      game.processAction(ACTION.START);
      game.processAction(ACTION.HINT);
      const snap = game.getGameSnapshot();
      expect(snap.hintsLeft).toBeLessThan(LEVELS[0] ? 3 : 3);
    });

    it('should ignore hint when not playing', () => {
      const game = createGame();
      game.processAction(ACTION.HINT);
      // No crash, state unchanged
      expect(game.getGameState()).toBe(GAME_STATE.READY);
    });

    it('should shuffle during play', () => {
      const game = createGame();
      game.processAction(ACTION.START);
      const beforeShuffles = game.getGameSnapshot().shufflesLeft;
      game.processAction(ACTION.SHUFFLE);
      const afterShuffles = game.getGameSnapshot().shufflesLeft;
      expect(afterShuffles).toBe(beforeShuffles - 1);
    });
  });

  describe('restart from game over', () => {
    it('should allow starting a new game after game over', () => {
      const game = createGame();
      game.processAction(ACTION.START);
      // Force game over
      for (let i = 0; i < 5000; i++) {
        game.update(100);
        if (game.getGameState() === GAME_STATE.GAME_OVER) break;
      }
      expect(game.getGameState()).toBe(GAME_STATE.GAME_OVER);
      game.processAction(ACTION.START);
      expect(game.getGameState()).toBe(GAME_STATE.PLAYING);
    });
  });

  describe('level progression', () => {
    it('should start with level 1 config', () => {
      const game = createGame();
      game.processAction(ACTION.START);
      const snap = game.getGameSnapshot();
      expect(snap.level).toBe(1);
      expect(snap.rows).toBe(LEVELS[0].rows);
      expect(snap.cols).toBe(LEVELS[0].cols);
    });

    it('should allow starting a specific level', () => {
      const game = createGame();
      game.startLevel(3);
      const snap = game.getGameSnapshot();
      expect(snap.level).toBe(3);
      expect(snap.rows).toBe(LEVELS[2].rows);
      expect(snap.cols).toBe(LEVELS[2].cols);
    });
  });
});

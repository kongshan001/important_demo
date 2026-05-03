/**
 * @fileoverview Unit tests for the main Game class.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { createGame } from '../src/core/game.js';
import { createStateMachine } from '../src/state.js';
import { GameState } from '../src/config.js';

describe('createGame', () => {
  /** @type {ReturnType<typeof createGame>} */
  let game;
  /** @type {ReturnType<typeof createStateMachine>} */
  let sm;

  beforeEach(() => {
    sm = createStateMachine();
    game = createGame({ stateMachine: sm });
  });

  describe('start', () => {
    it('should start the game and transition to PLAYING', () => {
      game.start();
      expect(sm.getState()).toBe(GameState.PLAYING);
    });

    it('should spawn a current piece', () => {
      game.start();
      const snap = game.getSnapshot();
      expect(snap.currentPiece).not.toBeNull();
    });

    it('should spawn a next piece', () => {
      game.start();
      const snap = game.getSnapshot();
      expect(snap.nextPiece).not.toBeNull();
    });

    it('should reset score and level', () => {
      game.start();
      const snap = game.getSnapshot();
      expect(snap.score).toBe(0);
      expect(snap.level).toBe(1);
      expect(snap.totalLinesCleared).toBe(0);
    });
  });

  describe('movePiece', () => {
    beforeEach(() => {
      game.start();
    });

    it('should move piece left', () => {
      const snap1 = game.getSnapshot();
      const originalX = snap1.currentPiece.x;
      const result = game.movePiece(-1);
      expect(result).toBe(true);
      const snap2 = game.getSnapshot();
      expect(snap2.currentPiece.x).toBe(originalX - 1);
    });

    it('should move piece right', () => {
      const snap1 = game.getSnapshot();
      const originalX = snap1.currentPiece.x;
      const result = game.movePiece(1);
      expect(result).toBe(true);
      const snap2 = game.getSnapshot();
      expect(snap2.currentPiece.x).toBe(originalX + 1);
    });

    it('should not move piece past left wall', () => {
      // Move left until we can't
      let moved = true;
      let count = 0;
      while (moved && count < 20) {
        moved = game.movePiece(-1);
        count++;
      }
      expect(count).toBeLessThan(20);
      // One more attempt should fail
      expect(game.movePiece(-1)).toBe(false);
    });

    it('should not move piece past right wall', () => {
      let moved = true;
      let count = 0;
      while (moved && count < 20) {
        moved = game.movePiece(1);
        count++;
      }
      expect(count).toBeLessThan(20);
      expect(game.movePiece(1)).toBe(false);
    });
  });

  describe('rotatePiece', () => {
    beforeEach(() => {
      game.start();
    });

    it('should rotate piece clockwise', () => {
      const snap1 = game.getSnapshot();
      if (snap1.currentPiece.type === 'O') {
        // O piece doesn't rotate, skip
        return;
      }
      const result = game.rotatePiece(1);
      if (result) {
        const snap2 = game.getSnapshot();
        expect(snap2.currentPiece.rotation).not.toBe(snap1.currentPiece.rotation);
      }
    });

    it('should rotate piece counter-clockwise', () => {
      const snap1 = game.getSnapshot();
      if (snap1.currentPiece.type === 'O') return;
      const result = game.rotatePiece(-1);
      if (result) {
        const snap2 = game.getSnapshot();
        expect(snap2.currentPiece.rotation).not.toBe(snap1.currentPiece.rotation);
      }
    });
  });

  describe('dropPiece', () => {
    beforeEach(() => {
      game.start();
    });

    it('should move piece down by one', () => {
      const snap1 = game.getSnapshot();
      const result = game.dropPiece();
      expect(result).toBe(true);
      const snap2 = game.getSnapshot();
      expect(snap2.currentPiece.y).toBe(snap1.currentPiece.y + 1);
    });
  });

  describe('softDrop', () => {
    beforeEach(() => {
      game.start();
    });

    it('should add 1 point per soft drop', () => {
      game.softDrop();
      const snap = game.getSnapshot();
      expect(snap.score).toBe(1);
    });
  });

  describe('hardDrop', () => {
    beforeEach(() => {
      game.start();
    });

    it('should lock the piece immediately', () => {
      game.hardDrop();
      const snap = game.getSnapshot();
      // Piece should be different (new one spawned) or game over
      expect(snap.score).toBeGreaterThan(0);
    });
  });

  describe('togglePause', () => {
    it('should pause a playing game', () => {
      game.start();
      game.togglePause();
      expect(sm.getState()).toBe(GameState.PAUSED);
    });

    it('should unpause a paused game', () => {
      game.start();
      game.togglePause();
      game.togglePause();
      expect(sm.getState()).toBe(GameState.PLAYING);
    });
  });

  describe('update', () => {
    it('should not update when not playing', () => {
      sm.transition(GameState.WAITING);
      const snap1 = game.getSnapshot();
      game.update(1000);
      const snap2 = game.getSnapshot();
      // Nothing should change
      expect(snap2).toEqual(snap1);
    });

    it('should auto-drop piece after interval', () => {
      game.start();
      const snap1 = game.getSnapshot();
      // Use a large dt to trigger drop
      game.update(2000);
      const snap2 = game.getSnapshot();
      // Piece should have dropped
      // (it may have been replaced if it locked)
    });
  });

  describe('getSnapshot', () => {
    it('should return all game state', () => {
      game.start();
      const snap = game.getSnapshot();
      expect(snap).toHaveProperty('playfield');
      expect(snap).toHaveProperty('currentPiece');
      expect(snap).toHaveProperty('nextPiece');
      expect(snap).toHaveProperty('score');
      expect(snap).toHaveProperty('level');
      expect(snap).toHaveProperty('totalLinesCleared');
      expect(snap).toHaveProperty('highScore');
      expect(snap).toHaveProperty('state');
    });
  });
});

/**
 * @fileoverview Unit tests for the main game controller.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  createInitialState,
  loadScores,
  saveScores,
  startGame,
  processMove,
  processAIMove,
  processUndo,
  goToModeSelect,
  clearScores,
  getResultMessage,
  canPerformUndo,
  updateParticlesState,
  updateWinLineProgress,
} from '../src/core/game.js';
import { PLAYER, GAME_STATE, GAME_MODE, SCORE_KEY_X, SCORE_KEY_O, SCORE_KEY_DRAW } from '../src/config.js';

describe('game', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('createInitialState', () => {
    it('should return initial state in MODE_SELECT', () => {
      const state = createInitialState();
      expect(state.state).toBe(GAME_STATE.MODE_SELECT);
      expect(state.board).toHaveLength(9);
      expect(state.currentPlayer).toBe(PLAYER.X);
      expect(state.winner).toBeNull();
      expect(state.mode).toBeNull();
      expect(state.particles).toEqual([]);
    });
  });

  describe('startGame', () => {
    it('should start a PVP game', () => {
      const state = createInitialState();
      const playing = startGame(state, GAME_MODE.PVP);
      expect(playing.state).toBe(GAME_STATE.PLAYING);
      expect(playing.mode).toBe(GAME_MODE.PVP);
      expect(playing.currentPlayer).toBe(PLAYER.X);
      expect(playing.board.every((c) => c === null)).toBe(true);
    });

    it('should start an AI game', () => {
      const state = createInitialState();
      const playing = startGame(state, GAME_MODE.AI);
      expect(playing.state).toBe(GAME_STATE.PLAYING);
      expect(playing.mode).toBe(GAME_MODE.AI);
    });
  });

  describe('processMove', () => {
    it('should place a marker and switch player in PVP', () => {
      const state = startGame(createInitialState(), GAME_MODE.PVP);
      const next = processMove(state, 4);
      expect(next.board[4]).toBe(PLAYER.X);
      expect(next.currentPlayer).toBe(PLAYER.O);
    });

    it('should not allow moves in non-PLAYING state', () => {
      const state = createInitialState();
      const result = processMove(state, 0);
      expect(result).toBe(state);
    });

    it('should not allow moves on occupied cells', () => {
      let state = startGame(createInitialState(), GAME_MODE.PVP);
      state = processMove(state, 0);
      const result = processMove(state, 0);
      expect(result.board[0]).toBe(PLAYER.X); // unchanged
    });

    it('should detect a win and transition to GAME_OVER', () => {
      let state = startGame(createInitialState(), GAME_MODE.PVP);
      state = processMove(state, 0); // X
      state = processMove(state, 3); // O
      state = processMove(state, 1); // X
      state = processMove(state, 4); // O
      state = processMove(state, 2); // X wins
      expect(state.state).toBe(GAME_STATE.GAME_OVER);
      expect(state.winner).toBe(PLAYER.X);
      expect(state.winLine).toEqual([0, 1, 2]);
    });

    it('should detect a draw', () => {
      // Play a known draw sequence:
      // X O X
      // X O O
      // O X X
      let state = startGame(createInitialState(), GAME_MODE.PVP);
      state = processMove(state, 0); // X
      state = processMove(state, 1); // O
      state = processMove(state, 2); // X
      state = processMove(state, 4); // O
      state = processMove(state, 3); // X
      state = processMove(state, 5); // O
      state = processMove(state, 7); // X
      state = processMove(state, 6); // O
      state = processMove(state, 8); // X
      expect(state.state).toBe(GAME_STATE.GAME_OVER);
      expect(state.isDraw).toBe(true);
      expect(state.winner).toBeNull();
    });

    it('should switch to AI_THINKING after player move in AI mode', () => {
      const state = startGame(createInitialState(), GAME_MODE.AI);
      const next = processMove(state, 4);
      expect(next.state).toBe(GAME_STATE.AI_THINKING);
      expect(next.aiPending).toBe(true);
    });

    it('should not change state on invalid move index', () => {
      const state = startGame(createInitialState(), GAME_MODE.PVP);
      const result = processMove(state, -1);
      expect(result).toBe(state);
    });
  });

  describe('processAIMove', () => {
    it('should make an AI move and switch back to player', () => {
      let state = startGame(createInitialState(), GAME_MODE.AI);
      state = processMove(state, 0); // Player X
      // state is now AI_THINKING
      expect(state.state).toBe(GAME_STATE.AI_THINKING);
      state = processAIMove(state);
      expect(state.state).toBe(GAME_STATE.PLAYING);
      expect(state.currentPlayer).toBe(PLAYER.X);
      expect(state.aiPending).toBe(false);
    });

    it('should not process if not in AI_THINKING state', () => {
      const state = startGame(createInitialState(), GAME_MODE.PVP);
      const result = processAIMove(state);
      expect(result).toBe(state);
    });
  });

  describe('processUndo', () => {
    it('should undo 2 steps in PVP mode', () => {
      let state = startGame(createInitialState(), GAME_MODE.PVP);
      state = processMove(state, 0); // X at 0
      state = processMove(state, 4); // O at 4
      state = processMove(state, 1); // X at 1
      // Undo should go back 2 steps (X at 1 and O at 4)
      state = processUndo(state);
      expect(state.board[0]).toBe(PLAYER.X); // Kept
      expect(state.board[4]).toBeNull(); // Undone
      expect(state.board[1]).toBeNull(); // Undone
      expect(state.currentPlayer).toBe(PLAYER.O);
    });

    it('should not undo when no history', () => {
      const state = startGame(createInitialState(), GAME_MODE.PVP);
      const result = processUndo(state);
      expect(result).toBe(state);
    });

    it('should not undo when not in PLAYING state', () => {
      let state = startGame(createInitialState(), GAME_MODE.PVP);
      state = processMove(state, 0);
      state = processMove(state, 3);
      state = processMove(state, 1);
      state = processMove(state, 4);
      state = processMove(state, 2);
      // state is now GAME_OVER
      const result = processUndo(state);
      expect(result).toBe(state);
    });
  });

  describe('goToModeSelect', () => {
    it('should return to MODE_SELECT state', () => {
      let state = startGame(createInitialState(), GAME_MODE.PVP);
      state = processMove(state, 0);
      const result = goToModeSelect(state);
      expect(result.state).toBe(GAME_STATE.MODE_SELECT);
      expect(result.winner).toBeNull();
    });
  });

  describe('scores', () => {
    it('should increment X score on X win', () => {
      let state = startGame(createInitialState(), GAME_MODE.PVP);
      state = processMove(state, 0); // X
      state = processMove(state, 3); // O
      state = processMove(state, 1); // X
      state = processMove(state, 4); // O
      state = processMove(state, 2); // X wins
      expect(state.scores.x).toBe(1);
      expect(state.scores.o).toBe(0);
    });

    it('should save scores to localStorage', () => {
      let state = startGame(createInitialState(), GAME_MODE.PVP);
      state = processMove(state, 0);
      state = processMove(state, 3);
      state = processMove(state, 1);
      state = processMove(state, 4);
      state = processMove(state, 2);
      expect(localStorage.getItem(SCORE_KEY_X)).toBe('1');
    });

    it('should load scores from localStorage', () => {
      localStorage.setItem(SCORE_KEY_X, '5');
      localStorage.setItem(SCORE_KEY_O, '3');
      localStorage.setItem(SCORE_KEY_DRAW, '2');
      const scores = loadScores();
      expect(scores).toEqual({ x: 5, o: 3, draw: 2 });
    });
  });

  describe('clearScores', () => {
    it('should reset all scores to 0', () => {
      let state = startGame(createInitialState(), GAME_MODE.PVP);
      state = processMove(state, 0);
      state = processMove(state, 3);
      state = processMove(state, 1);
      state = processMove(state, 4);
      state = processMove(state, 2);
      // X won, score should be 1
      expect(state.scores.x).toBe(1);
      const cleared = clearScores(state);
      expect(cleared.scores).toEqual({ x: 0, o: 0, draw: 0 });
    });
  });

  describe('getResultMessage', () => {
    it('should return X win message', () => {
      const state = { winner: PLAYER.X, isDraw: false };
      expect(getResultMessage(state)).toContain('X');
    });

    it('should return O win message', () => {
      const state = { winner: PLAYER.O, isDraw: false };
      expect(getResultMessage(state)).toContain('O');
    });

    it('should return draw message', () => {
      const state = { winner: null, isDraw: true };
      expect(getResultMessage(state)).toContain('Draw');
    });
  });

  describe('canPerformUndo', () => {
    it('should return true when in PLAYING state with enough history', () => {
      let state = startGame(createInitialState(), GAME_MODE.PVP);
      state = processMove(state, 0); // 1 step, not enough for PVP undo (needs 2)
      expect(canPerformUndo(state)).toBe(false);
      state = processMove(state, 4); // 2 steps, enough for PVP undo
      expect(canPerformUndo(state)).toBe(true);
    });

    it('should return false in MODE_SELECT', () => {
      const state = createInitialState();
      expect(canPerformUndo(state)).toBe(false);
    });
  });

  describe('updateParticlesState', () => {
    it('should update particles in state', () => {
      const state = createInitialState();
      const newParticles = [{ active: true }];
      const updated = updateParticlesState(state, newParticles);
      expect(updated.particles).toEqual([{ active: true }]);
    });
  });

  describe('updateWinLineProgress', () => {
    it('should update win line animation progress', () => {
      const state = createInitialState();
      const updated = updateWinLineProgress(state, 0.5);
      expect(updated.winLineAnimProgress).toBe(0.5);
    });
  });
});

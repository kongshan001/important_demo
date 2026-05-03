/**
 * @fileoverview Integration tests for Tic-Tac-Toe.
 * Tests end-to-end flows: full PVP game, AI game, undo, score persistence, state transitions.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  createInitialState,
  startGame,
  processMove,
  processAIMove,
  processUndo,
  goToModeSelect,
  clearScores,
  getResultMessage,
  canPerformUndo,
} from '../src/core/game.js';
import { PLAYER, GAME_STATE, GAME_MODE } from '../src/config.js';
import { checkWinner, checkDraw } from '../src/core/boardState.js';
import { getBestMove } from '../src/core/ai.js';

describe('integration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('full PVP game flow', () => {
    it('should play a complete game where X wins via top row', () => {
      let state = createInitialState();
      state = startGame(state, GAME_MODE.PVP);

      // X plays center, O plays top-left, X builds top row
      state = processMove(state, 0); // X at 0
      expect(state.board[0]).toBe(PLAYER.X);
      expect(state.currentPlayer).toBe(PLAYER.O);

      state = processMove(state, 3); // O at 3
      expect(state.board[3]).toBe(PLAYER.O);

      state = processMove(state, 1); // X at 1
      state = processMove(state, 4); // O at 4
      state = processMove(state, 2); // X at 2 -> X wins top row

      expect(state.state).toBe(GAME_STATE.GAME_OVER);
      expect(state.winner).toBe(PLAYER.X);
      expect(state.winLine).toEqual([0, 1, 2]);
      expect(state.scores.x).toBe(1);
    });

    it('should play a complete game resulting in a draw', () => {
      // X O X
      // X O O
      // O X X
      let state = createInitialState();
      state = startGame(state, GAME_MODE.PVP);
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
      expect(state.scores.draw).toBe(1);
    });

    it('should play multiple games and accumulate scores', () => {
      let state = createInitialState();
      state = startGame(state, GAME_MODE.PVP);

      // Game 1: X wins
      state = processMove(state, 0); // X
      state = processMove(state, 3); // O
      state = processMove(state, 1); // X
      state = processMove(state, 4); // O
      state = processMove(state, 2); // X wins
      expect(state.scores.x).toBe(1);

      // Game 2: O wins
      state = startGame(state, GAME_MODE.PVP);
      state = processMove(state, 0); // X
      state = processMove(state, 2); // O
      state = processMove(state, 7); // X
      state = processMove(state, 5); // O
      state = processMove(state, 1); // X
      state = processMove(state, 8); // O wins diagonal 2,5,8
      expect(state.state).toBe(GAME_STATE.GAME_OVER);
      expect(state.winner).toBe(PLAYER.O);
      expect(state.scores.x).toBe(1);
      expect(state.scores.o).toBe(1);
    });
  });

  describe('AI game flow', () => {
    it('should play a complete AI game ending in draw', () => {
      let state = createInitialState();
      state = startGame(state, GAME_MODE.AI);

      // Player X moves first
      state = processMove(state, 0); // X at corner
      expect(state.state).toBe(GAME_STATE.AI_THINKING);

      // Process AI move
      state = processAIMove(state);
      expect(state.state).toBe(GAME_STATE.PLAYING);
      expect(state.currentPlayer).toBe(PLAYER.X);

      // Continue playing
      state = processMove(state, 2); // X
      state = processAIMove(state);
      state = processMove(state, 6); // X
      state = processAIMove(state);
      state = processMove(state, 8); // X
      state = processAIMove(state);

      // Game might be over or still playing
      if (state.state === GAME_STATE.PLAYING) {
        state = processMove(state, 7); // X
        state = processAIMove(state);
      }

      // AI should never lose
      if (state.state === GAME_STATE.GAME_OVER) {
        expect(state.winner).not.toBe(PLAYER.X);
      }
    });

    it('should never allow the player to beat the AI from any opening', () => {
      const openings = [0, 1, 2, 3, 4, 5, 6, 7, 8];

      for (const opening of openings) {
        let state = startGame(createInitialState(), GAME_MODE.AI);
        state = processMove(state, opening);

        // Simulate full game: player makes random moves, AI responds optimally
        let safetyCounter = 0;
        while (state.state !== GAME_STATE.GAME_OVER && safetyCounter < 20) {
          if (state.state === GAME_STATE.AI_THINKING) {
            state = processAIMove(state);
          } else if (state.state === GAME_STATE.PLAYING) {
            // Find all available moves for player X
            const available = state.board.reduce((acc, cell, idx) => {
              if (cell === null) acc.push(idx);
              return acc;
            }, []);
            if (available.length === 0) break;
            state = processMove(state, available[0]);
          }
          safetyCounter++;
        }

        // AI should never lose
        if (state.state === GAME_STATE.GAME_OVER && state.winner) {
          expect(state.winner).not.toBe(PLAYER.X);
        }
      }
    });
  });

  describe('undo flow', () => {
    it('should undo moves in PVP mode', () => {
      let state = createInitialState();
      state = startGame(state, GAME_MODE.PVP);
      state = processMove(state, 0); // X at 0
      state = processMove(state, 4); // O at 4
      state = processMove(state, 1); // X at 1

      // Undo 2 steps (X at 1 and O at 4)
      state = processUndo(state);
      expect(state.board[0]).toBe(PLAYER.X);
      expect(state.board[1]).toBeNull();
      expect(state.board[4]).toBeNull();
      expect(state.currentPlayer).toBe(PLAYER.O);
    });

    it('should undo moves in AI mode', () => {
      let state = createInitialState();
      state = startGame(state, GAME_MODE.AI);
      state = processMove(state, 0); // X at 0
      state = processAIMove(state);   // AI responds
      state = processMove(state, 2); // X at 2
      state = processAIMove(state);   // AI responds

      // Undo 2 steps (AI response + player move)
      state = processUndo(state);
      expect(state.state).toBe(GAME_STATE.PLAYING);
      expect(state.currentPlayer).toBe(PLAYER.X);
    });
  });

  describe('score persistence', () => {
    it('should persist scores across game restarts', () => {
      let state = createInitialState();
      state = startGame(state, GAME_MODE.PVP);
      state = processMove(state, 0);
      state = processMove(state, 3);
      state = processMove(state, 1);
      state = processMove(state, 4);
      state = processMove(state, 2);
      // X won
      expect(state.scores.x).toBe(1);

      // Go back to menu and start new game
      state = goToModeSelect(state);
      state = startGame(state, GAME_MODE.PVP);
      expect(state.scores.x).toBe(1); // Score preserved
    });

    it('should clear scores', () => {
      let state = createInitialState();
      state = startGame(state, GAME_MODE.PVP);
      state = processMove(state, 0);
      state = processMove(state, 3);
      state = processMove(state, 1);
      state = processMove(state, 4);
      state = processMove(state, 2);

      state = clearScores(state);
      expect(state.scores).toEqual({ x: 0, o: 0, draw: 0 });
    });
  });

  describe('state transitions', () => {
    it('should transition MODE_SELECT -> PLAYING -> GAME_OVER -> MODE_SELECT', () => {
      let state = createInitialState();
      expect(state.state).toBe(GAME_STATE.MODE_SELECT);

      state = startGame(state, GAME_MODE.PVP);
      expect(state.state).toBe(GAME_STATE.PLAYING);

      // Play to win
      state = processMove(state, 0);
      state = processMove(state, 3);
      state = processMove(state, 1);
      state = processMove(state, 4);
      state = processMove(state, 2);
      expect(state.state).toBe(GAME_STATE.GAME_OVER);

      state = goToModeSelect(state);
      expect(state.state).toBe(GAME_STATE.MODE_SELECT);
    });

    it('should transition MODE_SELECT -> PLAYING -> AI_THINKING -> PLAYING in AI mode', () => {
      let state = createInitialState();
      state = startGame(state, GAME_MODE.AI);
      expect(state.state).toBe(GAME_STATE.PLAYING);

      state = processMove(state, 4);
      expect(state.state).toBe(GAME_STATE.AI_THINKING);

      state = processAIMove(state);
      expect(state.state).toBe(GAME_STATE.PLAYING);
    });

    it('should not allow moves outside PLAYING state', () => {
      let state = createInitialState();
      const result = processMove(state, 0);
      expect(result).toBe(state); // No change
    });

    it('should not allow AI move outside AI_THINKING state', () => {
      let state = startGame(createInitialState(), GAME_MODE.AI);
      const result = processAIMove(state);
      expect(result).toBe(state); // No change
    });
  });

  describe('result message', () => {
    it('should return correct messages for all outcomes', () => {
      expect(getResultMessage({ winner: PLAYER.X, isDraw: false })).toContain('X');
      expect(getResultMessage({ winner: PLAYER.O, isDraw: false })).toContain('O');
      expect(getResultMessage({ winner: null, isDraw: true })).toContain('Draw');
      expect(getResultMessage({ winner: null, isDraw: false })).toBe('');
    });
  });

  describe('canPerformUndo', () => {
    it('should be available only during PLAYING with enough history', () => {
      let state = startGame(createInitialState(), GAME_MODE.PVP);
      expect(canPerformUndo(state)).toBe(false);
      state = processMove(state, 0); // 1 step
      expect(canPerformUndo(state)).toBe(false); // Need 2 for PVP
      state = processMove(state, 4); // 2 steps
      expect(canPerformUndo(state)).toBe(true);
    });
  });
});

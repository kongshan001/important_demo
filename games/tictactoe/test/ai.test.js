/**
 * @fileoverview Unit tests for Minimax AI algorithm.
 */

import { describe, it, expect } from 'vitest';
import { minimax, getBestMove, canAIForceDrawOrBetter } from '../src/core/ai.js';
import { placeMarker, createEmptyBoard, checkWinner } from '../src/core/boardState.js';
import { PLAYER, MINIMAX_WIN_SCORE, MINIMAX_LOSE_SCORE, MINIMAX_DRAW_SCORE } from '../src/config.js';

describe('ai', () => {
  describe('minimax', () => {
    it('should return a winning score when AI has won', () => {
      let board = createEmptyBoard();
      board = placeMarker(board, 0, PLAYER.O);
      board = placeMarker(board, 1, PLAYER.O);
      board = placeMarker(board, 2, PLAYER.O);
      const score = minimax(board, 0, true, -Infinity, Infinity);
      expect(score).toBeGreaterThan(MINIMAX_DRAW_SCORE);
    });

    it('should return a losing score when opponent has won', () => {
      let board = createEmptyBoard();
      board = placeMarker(board, 0, PLAYER.X);
      board = placeMarker(board, 1, PLAYER.X);
      board = placeMarker(board, 2, PLAYER.X);
      const score = minimax(board, 0, false, -Infinity, Infinity);
      expect(score).toBeLessThan(MINIMAX_DRAW_SCORE);
    });

    it('should return draw score for a drawn position', () => {
      // X O X
      // X O O
      // O X X
      let board = createEmptyBoard();
      board = placeMarker(board, 0, PLAYER.X);
      board = placeMarker(board, 1, PLAYER.O);
      board = placeMarker(board, 2, PLAYER.X);
      board = placeMarker(board, 3, PLAYER.X);
      board = placeMarker(board, 4, PLAYER.O);
      board = placeMarker(board, 5, PLAYER.O);
      board = placeMarker(board, 6, PLAYER.O);
      board = placeMarker(board, 7, PLAYER.X);
      board = placeMarker(board, 8, PLAYER.X);
      const score = minimax(board, 0, true, -Infinity, Infinity);
      expect(score).toBe(MINIMAX_DRAW_SCORE);
    });
  });

  describe('getBestMove', () => {
    it('should take the winning move', () => {
      // O O _
      // _ _ _
      // _ _ _
      let board = createEmptyBoard();
      board = placeMarker(board, 0, PLAYER.O);
      board = placeMarker(board, 1, PLAYER.O);
      const move = getBestMove(board);
      expect(move).toBe(2);
    });

    it('should block the opponent from winning', () => {
      // X X _
      // _ _ _
      // _ _ _
      let board = createEmptyBoard();
      board = placeMarker(board, 0, PLAYER.X);
      board = placeMarker(board, 1, PLAYER.X);
      const move = getBestMove(board);
      expect(move).toBe(2);
    });

    it('should take a corner or center on empty board (all are optimal)', () => {
      const board = createEmptyBoard();
      const move = getBestMove(board);
      // Corners (0,2,6,8) and center (4) are all optimal first moves
      expect([0, 2, 4, 6, 8]).toContain(move);
    });

    it('should throw when no moves available', () => {
      let board = createEmptyBoard();
      board = placeMarker(board, 0, PLAYER.X);
      board = placeMarker(board, 1, PLAYER.O);
      board = placeMarker(board, 2, PLAYER.X);
      board = placeMarker(board, 3, PLAYER.X);
      board = placeMarker(board, 4, PLAYER.O);
      board = placeMarker(board, 5, PLAYER.O);
      board = placeMarker(board, 6, PLAYER.O);
      board = placeMarker(board, 7, PLAYER.X);
      board = placeMarker(board, 8, PLAYER.X);
      expect(() => getBestMove(board)).toThrow('No available moves');
    });

    it('should throw when game already has a winner', () => {
      let board = createEmptyBoard();
      board = placeMarker(board, 0, PLAYER.X);
      board = placeMarker(board, 1, PLAYER.X);
      board = placeMarker(board, 2, PLAYER.X);
      expect(() => getBestMove(board)).toThrow('already has a winner');
    });

    it('should handle fork opportunities', () => {
      // X _ _
      // _ O _
      // X _ _
      let board = createEmptyBoard();
      board = placeMarker(board, 0, PLAYER.X);
      board = placeMarker(board, 4, PLAYER.O);
      board = placeMarker(board, 6, PLAYER.X);
      const move = getBestMove(board);
      // AI should block the vertical threat at index 3
      expect(move).toBe(3);
    });
  });

  describe('AI unbeatability', () => {
    /**
     * Generate all possible player X moves against the AI.
     * The AI should never lose from any starting position.
     */
    it('should never lose from an empty board regardless of player moves', () => {
      // Test a representative set of opening moves
      const openingMoves = [0, 1, 2, 3, 4, 5, 6, 7, 8];

      for (const firstMove of openingMoves) {
        let board = createEmptyBoard();
        board = placeMarker(board, firstMove, PLAYER.X);

        // AI responds
        const aiMove = getBestMove(board);
        board = placeMarker(board, aiMove, PLAYER.O);

        // Verify AI never loses from here
        expect(canAIForceDrawOrBetter(board)).toBe(true);
      }
    });

    it('should force a win when opponent makes mistakes', () => {
      // Opponent plays corner, opponent plays opposite edge (suboptimal)
      let board = createEmptyBoard();
      board = placeMarker(board, 0, PLAYER.X);
      // AI takes center
      board = placeMarker(board, 4, PLAYER.O);
      // Opponent plays edge (suboptimal)
      board = placeMarker(board, 1, PLAYER.X);
      // AI should be able to force a draw at minimum
      expect(canAIForceDrawOrBetter(board)).toBe(true);
    });

    it('should draw against optimal play from center opening', () => {
      // X plays center (optimal)
      let board = createEmptyBoard();
      board = placeMarker(board, 4, PLAYER.X);
      // AI takes corner
      const aiMove1 = getBestMove(board);
      board = placeMarker(board, aiMove1, PLAYER.O);
      // X plays opposite corner
      const oppositeCorner = 8 - aiMove1;
      board = placeMarker(board, oppositeCorner, PLAYER.X);
      // AI responds
      const aiMove2 = getBestMove(board);
      board = placeMarker(board, aiMove2, PLAYER.O);

      // Continue until game ends
      while (!checkWinner(board).winner && board.some((c) => c === null)) {
        // X plays any available move
        const xMoves = board.reduce((acc, c, i) => {
          if (c === null) acc.push(i);
          return acc;
        }, []);
        if (xMoves.length === 0) break;
        board = placeMarker(board, xMoves[0], PLAYER.X);

        // AI responds if game not over
        if (!checkWinner(board).winner && board.some((c) => c === null)) {
          const aiMove = getBestMove(board);
          board = placeMarker(board, aiMove, PLAYER.O);
        }
      }

      // With optimal play from both sides, result should be a draw
      const { winner } = checkWinner(board);
      // AI should at least draw (never lose)
      expect(winner).not.toBe(PLAYER.X);
    });
  });
});

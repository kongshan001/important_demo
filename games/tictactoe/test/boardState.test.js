/**
 * @fileoverview Unit tests for board state pure functions.
 */

import { describe, it, expect } from 'vitest';
import {
  createEmptyBoard,
  placeMarker,
  checkWinner,
  checkDraw,
  isGameOver,
  getEmptyCells,
  getNextPlayer,
  indexToRowCol,
  rowColToIndex,
  isValidMove,
  countMarker,
  getWinLines,
} from '../src/core/boardState.js';
import { PLAYER, BOARD_SIZE, TOTAL_CELLS } from '../src/config.js';

describe('boardState', () => {
  describe('createEmptyBoard', () => {
    it('should create a board with 9 null cells', () => {
      const board = createEmptyBoard();
      expect(board).toHaveLength(TOTAL_CELLS);
      expect(board.every((cell) => cell === null)).toBe(true);
    });
  });

  describe('placeMarker', () => {
    it('should place X at the given index', () => {
      const board = createEmptyBoard();
      const next = placeMarker(board, 4, PLAYER.X);
      expect(next[4]).toBe(PLAYER.X);
      expect(next).not.toBe(board);
    });

    it('should not mutate the original board', () => {
      const board = createEmptyBoard();
      placeMarker(board, 0, PLAYER.X);
      expect(board[0]).toBeNull();
    });

    it('should throw if the cell is occupied', () => {
      const board = placeMarker(createEmptyBoard(), 0, PLAYER.X);
      expect(() => placeMarker(board, 0, PLAYER.O)).toThrow('already occupied');
    });

    it('should throw if index is out of range', () => {
      const board = createEmptyBoard();
      expect(() => placeMarker(board, -1, PLAYER.X)).toThrow('out of range');
      expect(() => placeMarker(board, 9, PLAYER.X)).toThrow('out of range');
    });

    it('should throw if marker is invalid', () => {
      const board = createEmptyBoard();
      expect(() => placeMarker(board, 0, 'Z')).toThrow('Invalid marker');
    });
  });

  describe('checkWinner', () => {
    it('should detect a row win for X', () => {
      let board = createEmptyBoard();
      board = placeMarker(board, 0, PLAYER.X);
      board = placeMarker(board, 1, PLAYER.X);
      board = placeMarker(board, 2, PLAYER.X);
      const result = checkWinner(board);
      expect(result.winner).toBe(PLAYER.X);
      expect(result.line).toEqual([0, 1, 2]);
    });

    it('should detect a column win for O', () => {
      let board = createEmptyBoard();
      board = placeMarker(board, 2, PLAYER.O);
      board = placeMarker(board, 5, PLAYER.O);
      board = placeMarker(board, 8, PLAYER.O);
      const result = checkWinner(board);
      expect(result.winner).toBe(PLAYER.O);
      expect(result.line).toEqual([2, 5, 8]);
    });

    it('should detect a diagonal win (top-left to bottom-right)', () => {
      let board = createEmptyBoard();
      board = placeMarker(board, 0, PLAYER.X);
      board = placeMarker(board, 4, PLAYER.X);
      board = placeMarker(board, 8, PLAYER.X);
      const result = checkWinner(board);
      expect(result.winner).toBe(PLAYER.X);
      expect(result.line).toEqual([0, 4, 8]);
    });

    it('should detect a diagonal win (top-right to bottom-left)', () => {
      let board = createEmptyBoard();
      board = placeMarker(board, 2, PLAYER.O);
      board = placeMarker(board, 4, PLAYER.O);
      board = placeMarker(board, 6, PLAYER.O);
      const result = checkWinner(board);
      expect(result.winner).toBe(PLAYER.O);
      expect(result.line).toEqual([2, 4, 6]);
    });

    it('should return null when no winner', () => {
      const board = createEmptyBoard();
      const result = checkWinner(board);
      expect(result.winner).toBeNull();
      expect(result.line).toBeNull();
    });

    it('should return null for a partial game', () => {
      let board = createEmptyBoard();
      board = placeMarker(board, 0, PLAYER.X);
      board = placeMarker(board, 4, PLAYER.O);
      const result = checkWinner(board);
      expect(result.winner).toBeNull();
    });
  });

  describe('checkDraw', () => {
    it('should return false for an empty board', () => {
      expect(checkDraw(createEmptyBoard())).toBe(false);
    });

    it('should return false for a partially filled board', () => {
      let board = createEmptyBoard();
      board = placeMarker(board, 0, PLAYER.X);
      expect(checkDraw(board)).toBe(false);
    });

    it('should return true when board is full with no winner', () => {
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
      expect(checkDraw(board)).toBe(true);
      expect(checkWinner(board).winner).toBeNull();
    });
  });

  describe('isGameOver', () => {
    it('should return true when there is a winner', () => {
      let board = createEmptyBoard();
      board = placeMarker(board, 0, PLAYER.X);
      board = placeMarker(board, 1, PLAYER.X);
      board = placeMarker(board, 2, PLAYER.X);
      expect(isGameOver(board)).toBe(true);
    });

    it('should return true on draw', () => {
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
      expect(isGameOver(board)).toBe(true);
    });

    it('should return false during active play', () => {
      let board = createEmptyBoard();
      board = placeMarker(board, 0, PLAYER.X);
      expect(isGameOver(board)).toBe(false);
    });
  });

  describe('getEmptyCells', () => {
    it('should return all indices for an empty board', () => {
      const empty = getEmptyCells(createEmptyBoard());
      expect(empty).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    });

    it('should return only unoccupied indices', () => {
      let board = createEmptyBoard();
      board = placeMarker(board, 0, PLAYER.X);
      board = placeMarker(board, 4, PLAYER.O);
      const empty = getEmptyCells(board);
      expect(empty).toEqual([1, 2, 3, 5, 6, 7, 8]);
    });

    it('should return empty array for a full board', () => {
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
      expect(getEmptyCells(board)).toEqual([]);
    });
  });

  describe('getNextPlayer', () => {
    it('should return O when current is X', () => {
      expect(getNextPlayer(PLAYER.X)).toBe(PLAYER.O);
    });

    it('should return X when current is O', () => {
      expect(getNextPlayer(PLAYER.O)).toBe(PLAYER.X);
    });
  });

  describe('indexToRowCol', () => {
    it('should convert index 0 to row 0, col 0', () => {
      expect(indexToRowCol(0)).toEqual({ row: 0, col: 0 });
    });

    it('should convert index 4 to row 1, col 1', () => {
      expect(indexToRowCol(4)).toEqual({ row: 1, col: 1 });
    });

    it('should convert index 8 to row 2, col 2', () => {
      expect(indexToRowCol(8)).toEqual({ row: 2, col: 2 });
    });
  });

  describe('rowColToIndex', () => {
    it('should convert row 0, col 0 to index 0', () => {
      expect(rowColToIndex(0, 0)).toBe(0);
    });

    it('should convert row 1, col 1 to index 4', () => {
      expect(rowColToIndex(1, 1)).toBe(4);
    });

    it('should convert row 2, col 2 to index 8', () => {
      expect(rowColToIndex(2, 2)).toBe(8);
    });
  });

  describe('isValidMove', () => {
    it('should return true for an empty cell', () => {
      const board = createEmptyBoard();
      expect(isValidMove(board, 0)).toBe(true);
    });

    it('should return false for an occupied cell', () => {
      const board = placeMarker(createEmptyBoard(), 0, PLAYER.X);
      expect(isValidMove(board, 0)).toBe(false);
    });

    it('should return false for out-of-range index', () => {
      const board = createEmptyBoard();
      expect(isValidMove(board, -1)).toBe(false);
      expect(isValidMove(board, 9)).toBe(false);
    });
  });

  describe('countMarker', () => {
    it('should count 0 on empty board', () => {
      const board = createEmptyBoard();
      expect(countMarker(board, PLAYER.X)).toBe(0);
      expect(countMarker(board, PLAYER.O)).toBe(0);
    });

    it('should count correct number of markers', () => {
      let board = createEmptyBoard();
      board = placeMarker(board, 0, PLAYER.X);
      board = placeMarker(board, 4, PLAYER.X);
      board = placeMarker(board, 8, PLAYER.O);
      expect(countMarker(board, PLAYER.X)).toBe(2);
      expect(countMarker(board, PLAYER.O)).toBe(1);
    });
  });

  describe('getWinLines', () => {
    it('should return 8 winning lines', () => {
      const lines = getWinLines();
      expect(lines).toHaveLength(8);
    });

    it('should include all row lines', () => {
      const lines = getWinLines();
      expect(lines).toContainEqual([0, 1, 2]);
      expect(lines).toContainEqual([3, 4, 5]);
      expect(lines).toContainEqual([6, 7, 8]);
    });

    it('should include all column lines', () => {
      const lines = getWinLines();
      expect(lines).toContainEqual([0, 3, 6]);
      expect(lines).toContainEqual([1, 4, 7]);
      expect(lines).toContainEqual([2, 5, 8]);
    });

    it('should include both diagonal lines', () => {
      const lines = getWinLines();
      expect(lines).toContainEqual([0, 4, 8]);
      expect(lines).toContainEqual([2, 4, 6]);
    });
  });
});

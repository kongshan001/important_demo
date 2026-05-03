/**
 * @fileoverview Pure functions for Tic-Tac-Toe board state management.
 * No DOM dependencies. Board is a flat array of length 9.
 * Each cell is PLAYER.X, PLAYER.O, or null.
 */

import {
  BOARD_SIZE,
  TOTAL_CELLS,
  PLAYER,
  CELL_EMPTY,
} from '../config.js';

/**
 * Create a new empty board.
 * @returns {Array<string|null>} A flat array of 9 null values.
 */
export function createEmptyBoard() {
  return Array.from({ length: TOTAL_CELLS }, () => CELL_EMPTY);
}

/**
 * Place a marker on the board at the given index.
 * Returns a new board array (immutable).
 * @param {Array<string|null>} board - Current board state.
 * @param {number} index - Cell index (0-8).
 * @param {string} marker - PLAYER.X or PLAYER.O.
 * @returns {Array<string|null>} New board with the marker placed.
 * @throws {Error} If the cell is already occupied or index is out of range.
 */
export function placeMarker(board, index, marker) {
  if (index < 0 || index >= TOTAL_CELLS) {
    throw new Error(`Index ${index} out of range [0, ${TOTAL_CELLS - 1}]`);
  }
  if (board[index] !== CELL_EMPTY) {
    throw new Error(`Cell ${index} is already occupied by ${board[index]}`);
  }
  if (marker !== PLAYER.X && marker !== PLAYER.O) {
    throw new Error(`Invalid marker: ${marker}`);
  }
  const newBoard = [...board];
  newBoard[index] = marker;
  return newBoard;
}

/**
 * Get all winning line indices: three rows, three columns, two diagonals.
 * @returns {Array<Array<number>>} Array of 8 winning lines, each with 3 indices.
 */
export function getWinLines() {
  const lines = [];
  // Rows
  for (let row = 0; row < BOARD_SIZE; row++) {
    const start = row * BOARD_SIZE;
    lines.push([start, start + 1, start + 2]);
  }
  // Columns
  for (let col = 0; col < BOARD_SIZE; col++) {
    lines.push([col, col + BOARD_SIZE, col + 2 * BOARD_SIZE]);
  }
  // Diagonals
  lines.push([0, 4, 8]);
  lines.push([2, 4, 6]);
  return lines;
}

/** Pre-computed winning lines for performance */
const WIN_LINES = getWinLines();

/**
 * Check for a winner on the board.
 * @param {Array<string|null>} board - Current board state.
 * @returns {{ winner: string|null, line: Array<number>|null }}
 *   winner is PLAYER.X, PLAYER.O, or null. line is the winning indices or null.
 */
export function checkWinner(board) {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] !== CELL_EMPTY && board[a] === board[b] && board[b] === board[c]) {
      return { winner: board[a], line };
    }
  }
  return { winner: null, line: null };
}

/**
 * Check if the board is completely filled (draw condition).
 * @param {Array<string|null>} board - Current board state.
 * @returns {boolean} True if every cell is occupied.
 */
export function checkDraw(board) {
  return board.every((cell) => cell !== CELL_EMPTY);
}

/**
 * Check if the game is over (either a winner or draw).
 * @param {Array<string|null>} board - Current board state.
 * @returns {boolean} True if the game has ended.
 */
export function isGameOver(board) {
  const { winner } = checkWinner(board);
  return winner !== null || checkDraw(board);
}

/**
 * Get indices of all empty cells.
 * @param {Array<string|null>} board - Current board state.
 * @returns {Array<number>} Array of empty cell indices.
 */
export function getEmptyCells(board) {
  return board.reduce((acc, cell, idx) => {
    if (cell === CELL_EMPTY) acc.push(idx);
    return acc;
  }, []);
}

/**
 * Get the next player's marker (alternates X and O).
 * @param {string} currentMarker - The current player's marker.
 * @returns {string} The next player's marker.
 */
export function getNextPlayer(currentMarker) {
  return currentMarker === PLAYER.X ? PLAYER.O : PLAYER.X;
}

/**
 * Convert a cell index to row and column coordinates.
 * @param {number} index - Cell index (0-8).
 * @returns {{ row: number, col: number }}
 */
export function indexToRowCol(index) {
  return {
    row: Math.floor(index / BOARD_SIZE),
    col: index % BOARD_SIZE,
  };
}

/**
 * Convert row and column to a cell index.
 * @param {number} row - Row (0-2).
 * @param {number} col - Column (0-2).
 * @returns {number} Cell index (0-8).
 */
export function rowColToIndex(row, col) {
  return row * BOARD_SIZE + col;
}

/**
 * Check if a cell index is valid and empty on the board.
 * @param {Array<string|null>} board - Current board state.
 * @param {number} index - Cell index to check.
 * @returns {boolean} True if the cell is valid and empty.
 */
export function isValidMove(board, index) {
  return index >= 0 && index < TOTAL_CELLS && board[index] === CELL_EMPTY;
}

/**
 * Count the number of markers of a given type on the board.
 * @param {Array<string|null>} board - Current board state.
 * @param {string} marker - PLAYER.X or PLAYER.O.
 * @returns {number} Count of the given marker.
 */
export function countMarker(board, marker) {
  return board.filter((cell) => cell === marker).length;
}

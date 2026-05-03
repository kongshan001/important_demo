/**
 * @fileoverview Playfield data structure and collision detection pure functions.
 * The playfield is a 2D array (TOTAL_ROWS x COLS) where 0 means empty
 * and non-zero values represent locked piece type codes.
 */

import { COLS, TOTAL_ROWS, HIDDEN_ROWS } from '../config.js';

/**
 * Create an empty playfield.
 * @returns {string[][]} A TOTAL_ROWS x COLS 2D array filled with null
 */
export function createPlayfield() {
  const field = [];
  for (let row = 0; row < TOTAL_ROWS; row++) {
    field[row] = new Array(COLS).fill(null);
  }
  return field;
}

/**
 * Check if a piece at a given position is valid (no collisions, within bounds).
 * Pure function.
 * @param {string[][]} playfield - The current playfield state
 * @param {{ matrix: number[][], x: number, y: number }} piece - The piece to check
 * @returns {boolean} True if the position is valid
 */
export function isValidPosition(playfield, piece) {
  for (let row = 0; row < piece.matrix.length; row++) {
    for (let col = 0; col < piece.matrix[row].length; col++) {
      if (piece.matrix[row][col]) {
        const boardX = piece.x + col;
        const boardY = piece.y + row;

        // Check left/right walls
        if (boardX < 0 || boardX >= COLS) {
          return false;
        }

        // Check bottom wall
        if (boardY >= TOTAL_ROWS) {
          return false;
        }

        // Check collision with locked pieces (only if within visible bounds)
        if (boardY >= 0 && playfield[boardY][boardX] !== null) {
          return false;
        }
      }
    }
  }
  return true;
}

/**
 * Lock a piece onto the playfield.
 * Returns a new playfield with the piece cells filled in.
 * Pure function.
 * @param {string[][]} playfield - The current playfield state
 * @param {{ matrix: number[][], x: number, y: number, type: string }} piece
 * @returns {string[][]} New playfield with piece locked
 */
export function lockPiece(playfield, piece) {
  const newField = playfield.map(row => [...row]);
  for (let row = 0; row < piece.matrix.length; row++) {
    for (let col = 0; col < piece.matrix[row].length; col++) {
      if (piece.matrix[row][col]) {
        const boardX = piece.x + col;
        const boardY = piece.y + row;
        if (boardY >= 0 && boardY < TOTAL_ROWS && boardX >= 0 && boardX < COLS) {
          newField[boardY][boardX] = piece.type;
        }
      }
    }
  }
  return newField;
}

/**
 * Calculate the ghost piece Y position (where the piece would land).
 * Pure function.
 * @param {string[][]} playfield - The current playfield state
 * @param {{ matrix: number[][], x: number, y: number }} piece
 * @returns {number} The Y coordinate where the piece would rest
 */
export function getGhostY(playfield, piece) {
  let ghostY = piece.y;
  while (isValidPosition(playfield, { ...piece, y: ghostY + 1 })) {
    ghostY++;
  }
  return ghostY;
}

/**
 * Check if a piece is at or above the hidden rows (game over condition).
 * @param {{ matrix: number[][], x: number, y: number }} piece
 * @returns {boolean} True if any cell of the piece is in the hidden area
 */
export function isPieceInHiddenRows(piece) {
  for (let row = 0; row < piece.matrix.length; row++) {
    for (let col = 0; col < piece.matrix[row].length; col++) {
      if (piece.matrix[row][col] && piece.y + row < HIDDEN_ROWS) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Check if the playfield has any blocks in the hidden rows.
 * Used to detect game over after locking a piece.
 * @param {string[][]} playfield
 * @returns {boolean}
 */
export function hasBlocksInHiddenRows(playfield) {
  for (let row = 0; row < HIDDEN_ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (playfield[row][col] !== null) {
        return true;
      }
    }
  }
  return false;
}

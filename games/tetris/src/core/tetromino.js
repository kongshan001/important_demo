/**
 * @fileoverview Tetromino definitions and rotation pure functions.
 * Implements the 7 standard Tetris pieces (I, O, T, S, Z, J, L)
 * with matrix representations and SRS rotation.
 */

import { PIECE_COLORS, WALL_KICK_DATA } from '../config.js';

/**
 * Matrix definitions for each rotation state (0, R, 2, L) of each piece.
 * Each matrix uses 1s to represent filled cells.
 * Convention: rotation states go 0 -> R(1) -> 2(2) -> L(3) clockwise.
 */
const TETROMINO_MATRICES = {
  I: [
    [[0, 0, 0, 0],
     [1, 1, 1, 1],
     [0, 0, 0, 0],
     [0, 0, 0, 0]],
    [[0, 0, 1, 0],
     [0, 0, 1, 0],
     [0, 0, 1, 0],
     [0, 0, 1, 0]],
    [[0, 0, 0, 0],
     [0, 0, 0, 0],
     [1, 1, 1, 1],
     [0, 0, 0, 0]],
    [[0, 1, 0, 0],
     [0, 1, 0, 0],
     [0, 1, 0, 0],
     [0, 1, 0, 0]],
  ],
  O: [
    [[1, 1],
     [1, 1]],
    [[1, 1],
     [1, 1]],
    [[1, 1],
     [1, 1]],
    [[1, 1],
     [1, 1]],
  ],
  T: [
    [[0, 1, 0],
     [1, 1, 1],
     [0, 0, 0]],
    [[0, 1, 0],
     [0, 1, 1],
     [0, 1, 0]],
    [[0, 0, 0],
     [1, 1, 1],
     [0, 1, 0]],
    [[0, 1, 0],
     [1, 1, 0],
     [0, 1, 0]],
  ],
  S: [
    [[0, 1, 1],
     [1, 1, 0],
     [0, 0, 0]],
    [[0, 1, 0],
     [0, 1, 1],
     [0, 0, 1]],
    [[0, 0, 0],
     [0, 1, 1],
     [1, 1, 0]],
    [[1, 0, 0],
     [1, 1, 0],
     [0, 1, 0]],
  ],
  Z: [
    [[1, 1, 0],
     [0, 1, 1],
     [0, 0, 0]],
    [[0, 0, 1],
     [0, 1, 1],
     [0, 1, 0]],
    [[0, 0, 0],
     [1, 1, 0],
     [0, 1, 1]],
    [[0, 1, 0],
     [1, 1, 0],
     [1, 0, 0]],
  ],
  J: [
    [[1, 0, 0],
     [1, 1, 1],
     [0, 0, 0]],
    [[0, 1, 1],
     [0, 1, 0],
     [0, 1, 0]],
    [[0, 0, 0],
     [1, 1, 1],
     [0, 0, 1]],
    [[0, 1, 0],
     [0, 1, 0],
     [1, 1, 0]],
  ],
  L: [
    [[0, 0, 1],
     [1, 1, 1],
     [0, 0, 0]],
    [[0, 1, 0],
     [0, 1, 0],
     [0, 1, 1]],
    [[0, 0, 0],
     [1, 1, 1],
     [1, 0, 0]],
    [[1, 1, 0],
     [0, 1, 0],
     [0, 1, 0]],
  ],
};

/**
 * The 7 standard tetromino types.
 * @type {string[]}
 */
export const TETROMINO_TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

/**
 * Get the matrix for a tetromino at a given rotation state.
 * @param {string} type - Tetromino type (I/O/T/S/Z/J/L)
 * @param {number} rotation - Rotation state index (0-3)
 * @returns {number[][]} The matrix for this rotation state
 */
export function getMatrix(type, rotation) {
  const states = TETROMINO_MATRICES[type];
  if (!states) {
    throw new Error(`Unknown tetromino type: ${type}`);
  }
  const r = ((rotation % 4) + 4) % 4;
  return states[r].map(row => [...row]);
}

/**
 * Rotate a matrix clockwise by 90 degrees.
 * Pure function: returns a new matrix.
 * @param {number[][]} matrix - The matrix to rotate
 * @returns {number[][]} Rotated matrix
 */
export function rotateMatrixCW(matrix) {
  const size = matrix.length;
  const result = [];
  for (let i = 0; i < size; i++) {
    result[i] = [];
    for (let j = 0; j < size; j++) {
      result[i][j] = matrix[size - 1 - j][i];
    }
  }
  return result;
}

/**
 * Rotate a matrix counter-clockwise by 90 degrees.
 * Pure function: returns a new matrix.
 * @param {number[][]} matrix - The matrix to rotate
 * @returns {number[][]} Rotated matrix
 */
export function rotateMatrixCCW(matrix) {
  const size = matrix.length;
  const result = [];
  for (let i = 0; i < size; i++) {
    result[i] = [];
    for (let j = 0; j < size; j++) {
      result[i][j] = matrix[j][size - 1 - i];
    }
  }
  return result;
}

/**
 * Get the wall kick offsets for a rotation transition.
 * @param {string} type - Tetromino type
 * @param {number} fromRotation - Starting rotation state (0-3)
 * @param {number} toRotation - Target rotation state (0-3)
 * @returns {number[][]} Array of [dx, dy] kick offsets to try
 */
export function getWallKickOffsets(type, fromRotation, toRotation) {
  const key = `${fromRotation}>${toRotation}`;
  if (type === 'O') {
    // O piece never needs kicks
    return [[0, 0]];
  }
  const kickTable = type === 'I' ? WALL_KICK_DATA.I : WALL_KICK_DATA.JLSTZ;
  return kickTable[key] || [[0, 0]];
}

/**
 * Create a piece object representing a tetromino on the board.
 * @param {string} type - Tetromino type (I/O/T/S/Z/J/L)
 * @param {number} [x=0] - X position on the playfield
 * @param {number} [y=0] - Y position on the playfield
 * @param {number} [rotation=0] - Rotation state (0-3)
 * @returns {{ type: string, x: number, y: number, rotation: number, matrix: number[][], color: string }}
 */
export function createPiece(type, x = 0, y = 0, rotation = 0) {
  return {
    type,
    x,
    y,
    rotation,
    matrix: getMatrix(type, rotation),
    color: PIECE_COLORS[type],
  };
}

/**
 * Get the absolute cell positions occupied by a piece.
 * @param {{ matrix: number[][], x: number, y: number }} piece
 * @returns {{ x: number, y: number }[]} Array of absolute cell positions
 */
export function getPieceCells(piece) {
  const cells = [];
  for (let row = 0; row < piece.matrix.length; row++) {
    for (let col = 0; col < piece.matrix[row].length; col++) {
      if (piece.matrix[row][col]) {
        cells.push({ x: piece.x + col, y: piece.y + row });
      }
    }
  }
  return cells;
}

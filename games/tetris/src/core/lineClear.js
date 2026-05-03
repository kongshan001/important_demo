/**
 * @fileoverview Line clearing logic as pure functions.
 * Detects full rows, removes them, and shifts remaining rows down.
 */

import { COLS, TOTAL_ROWS, HIDDEN_ROWS } from '../config.js';

/**
 * Check if a single row is full (all cells occupied).
 * @param {(string|null)[]} row - A single row of the playfield
 * @returns {boolean} True if every cell is non-null
 */
export function isRowFull(row) {
  return row.every(cell => cell !== null);
}

/**
 * Get indices of all full rows in the playfield.
 * @param {(string|null)[][]} playfield
 * @returns {number[]} Array of row indices that are full
 */
export function getFullRows(playfield) {
  const fullRows = [];
  for (let row = HIDDEN_ROWS; row < TOTAL_ROWS; row++) {
    if (isRowFull(playfield[row])) {
      fullRows.push(row);
    }
  }
  return fullRows;
}

/**
 * Clear all full rows and shift remaining rows down.
 * Pure function: returns a new playfield.
 * @param {(string|null)[][]} playfield - Current playfield state
 * @returns {{ newPlayfield: (string|null)[][], linesCleared: number, clearedRows: number[] }}
 */
export function clearLines(playfield) {
  const fullRows = getFullRows(playfield);
  if (fullRows.length === 0) {
    return { newPlayfield: playfield.map(row => [...row]), linesCleared: 0, clearedRows: [] };
  }

  // Build new playfield: keep non-full rows, add empty rows at top
  const newField = [];
  const emptyRow = () => new Array(COLS).fill(null);

  // Add empty rows for each cleared line
  for (let i = 0; i < fullRows.length; i++) {
    newField.push(emptyRow());
  }

  // Copy non-full rows
  for (let row = 0; row < TOTAL_ROWS; row++) {
    if (!fullRows.includes(row)) {
      newField.push([...playfield[row]]);
    }
  }

  return {
    newPlayfield: newField,
    linesCleared: fullRows.length,
    clearedRows: fullRows,
  };
}

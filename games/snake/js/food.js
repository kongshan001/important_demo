/**
 * Food Generation Module
 *
 * Pure function for spawning food at random unoccupied grid cells.
 * No DOM dependencies.
 *
 * @module food
 */

'use strict';

/**
 * Generate a random food position that does not overlap with the snake.
 *
 * @param {{x: number, y: number}[]} snake - Current snake segments.
 * @param {number} cols - Grid columns.
 * @param {number} rows - Grid rows.
 * @returns {{x: number, y: number} | null} Food coordinates, or null if board is full.
 */
export function spawnFood(snake, cols, rows) {
  const occupied = new Set(snake.map(s => s.x + ',' + s.y));

  const freeCells = [];
  for (let x = 0; x < cols; x++) {
    for (let y = 0; y < rows; y++) {
      if (!occupied.has(x + ',' + y)) {
        freeCells.push({ x, y });
      }
    }
  }

  if (freeCells.length === 0) {
    return null;
  }

  const idx = Math.floor(Math.random() * freeCells.length);
  return freeCells[idx];
}

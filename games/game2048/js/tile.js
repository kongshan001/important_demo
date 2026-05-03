'use strict';

/**
 * Tile factory module for 2048 game.
 * Each tile is an immutable data object representing a numbered square on the grid.
 * @module tile
 */

let _nextId = 1;

/**
 * Reset the internal ID counter (useful for testing).
 */
export function resetTileIdCounter() {
  _nextId = 1;
}

/**
 * Get the current ID counter value (for testing).
 * @returns {number} The next ID that will be assigned.
 */
export function getNextTileId() {
  return _nextId;
}

/**
 * Create a new tile object.
 * @param {number} value - The numeric value of the tile (power of 2).
 * @param {number} row - Row position on the grid (0-indexed).
 * @param {number} col - Column position on the grid (0-indexed).
 * @returns {{ id: number, value: number, row: number, col: number }} A tile object.
 */
export function createTile(value, row, col) {
  return { id: _nextId++, value, row, col };
}

/**
 * Check if two tiles have the same value (eligible for merging).
 * @param {{ value: number }|null} a - First tile.
 * @param {{ value: number }|null} b - Second tile.
 * @returns {boolean} True if both tiles exist and have the same value.
 */
export function canMerge(a, b) {
  return a !== null && b !== null && a.value === b.value;
}

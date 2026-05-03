'use strict';

/**
 * Grid logic module for 2048 game.
 * Pure functions for grid creation, querying, and the core move/merge algorithm.
 * No DOM dependencies -- all functions operate on plain data structures.
 * @module grid
 */

import { GRID_SIZE, Direction } from './config.js';
import { createTile } from './tile.js';

/**
 * Create an empty GRID_SIZE x GRID_SIZE grid (all cells null).
 * @returns {Array<Array<{id:number,value:number,row:number,col:number}|null>>} A 4x4 grid.
 */
export function createEmptyGrid() {
  const grid = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    grid[r] = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      grid[r][c] = null;
    }
  }
  return grid;
}

/**
 * Get all empty cell positions in the grid.
 * @param {Array<Array<*>|null>} grid - The game grid.
 * @returns {Array<{row: number, col: number}>} Array of empty cell coordinates.
 */
export function getAvailableCells(grid) {
  const cells = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c] === null) {
        cells.push({ row: r, col: c });
      }
    }
  }
  return cells;
}

/**
 * Place a tile with a given value at the specified position.
 * @param {Array<Array<*>|null>} grid - The game grid (mutated in place).
 * @param {number} value - Tile value.
 * @param {number} row - Row index.
 * @param {number} col - Column index.
 * @returns {{ id: number, value: number, row: number, col: number }} The created tile.
 */
export function spawnTile(grid, value, row, col) {
  const tile = createTile(value, row, col);
  grid[row][col] = tile;
  return tile;
}

/**
 * Deep-clone a grid (creates new tile objects with same values).
 * @param {Array<Array<*>|null>} grid - The grid to clone.
 * @returns {Array<Array<*>|null>} A deep copy of the grid.
 */
export function cloneGrid(grid) {
  const copy = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    copy[r] = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = grid[r][c];
      if (cell === null) {
        copy[r][c] = null;
      } else {
        // Create a new tile object preserving the id
        copy[r][c] = { id: cell.id, value: cell.value, row: cell.row, col: cell.col };
      }
    }
  }
  return copy;
}

/**
 * Process a single row/column of tiles moving in one direction.
 * This is the core merge algorithm. Tiles slide toward index 0.
 * @param {Array<{value:number,id:number}|null>} line - An array of cells (length GRID_SIZE).
 * @returns {{ result: Array<{value:number,id:number,row:number,col:number}|null>, score: number, moved: boolean, mergedPositions: Array<number> }}
 */
function processLine(line) {
  // Filter out nulls to get compact tiles
  const tiles = line.filter(t => t !== null);
  const result = new Array(GRID_SIZE).fill(null);
  let score = 0;
  const mergedPositions = [];

  let writeIdx = 0;
  let i = 0;
  while (i < tiles.length) {
    if (i + 1 < tiles.length && tiles[i].value === tiles[i + 1].value) {
      // Merge: double the value
      const newValue = tiles[i].value * 2;
      result[writeIdx] = { id: tiles[i].id, value: newValue };
      mergedPositions.push(writeIdx);
      score += newValue;
      i += 2;
    } else {
      result[writeIdx] = { id: tiles[i].id, value: tiles[i].value };
      i += 1;
    }
    writeIdx++;
  }

  // Determine if anything moved
  let moved = false;
  // Compare values at each position
  for (let j = 0; j < GRID_SIZE; j++) {
    const orig = line[j];
    const res = result[j];
    if (orig === null && res !== null) moved = true;
    else if (orig !== null && res === null) moved = true;
    else if (orig !== null && res !== null && (orig.value !== res.value || orig.id !== res.id)) moved = true;
  }
  // If mergedPositions has entries, definitely moved
  if (mergedPositions.length > 0) moved = true;

  return { result, score, moved, mergedPositions };
}

/**
 * Extract a line (row or column) from the grid in the direction of movement.
 * For LEFT: extract row left-to-right.
 * For RIGHT: extract row right-to-left.
 * For UP: extract column top-to-bottom.
 * For DOWN: extract column bottom-to-top.
 * @param {Array<Array<*>>} grid - The grid.
 * @param {number} index - Row or column index.
 * @param {string} direction - The movement direction.
 * @returns {Array<*>} The extracted line.
 */
function extractLine(grid, index, direction) {
  switch (direction) {
    case Direction.LEFT:
      return grid[index].slice();
    case Direction.RIGHT:
      return grid[index].slice().reverse();
    case Direction.UP: {
      const line = [];
      for (let r = 0; r < GRID_SIZE; r++) line.push(grid[r][index]);
      return line;
    }
    case Direction.DOWN: {
      const line = [];
      for (let r = GRID_SIZE - 1; r >= 0; r--) line.push(grid[r][index]);
      return line;
    }
    default:
      return [];
  }
}

/**
 * Write a processed line back into the grid.
 * @param {Array<Array<*>>} grid - The grid (mutated).
 * @param {Array<*>} line - The processed line.
 * @param {number} index - Row or column index.
 * @param {string} direction - The movement direction.
 * @returns {Array<{row:number,col:number}>} Positions of merged cells in grid coordinates.
 */
function writeLine(grid, line, index, direction) {
  const mergedGridPositions = [];

  switch (direction) {
    case Direction.LEFT:
      for (let c = 0; c < GRID_SIZE; c++) {
        grid[index][c] = line[c] !== null
          ? { ...line[c], row: index, col: c }
          : null;
        if (line[c] !== null && line[c]._merged) {
          mergedGridPositions.push({ row: index, col: c });
        }
      }
      break;
    case Direction.RIGHT:
      for (let c = 0; c < GRID_SIZE; c++) {
        const gc = GRID_SIZE - 1 - c;
        grid[index][gc] = line[c] !== null
          ? { ...line[c], row: index, col: gc }
          : null;
        if (line[c] !== null && line[c]._merged) {
          mergedGridPositions.push({ row: index, col: gc });
        }
      }
      break;
    case Direction.UP:
      for (let r = 0; r < GRID_SIZE; r++) {
        grid[r][index] = line[r] !== null
          ? { ...line[r], row: r, col: index }
          : null;
        if (line[r] !== null && line[r]._merged) {
          mergedGridPositions.push({ row: r, col: index });
        }
      }
      break;
    case Direction.DOWN:
      for (let r = 0; r < GRID_SIZE; r++) {
        const gr = GRID_SIZE - 1 - r;
        grid[gr][index] = line[r] !== null
          ? { ...line[r], row: gr, col: index }
          : null;
        if (line[r] !== null && line[r]._merged) {
          mergedGridPositions.push({ row: gr, col: index });
        }
      }
      break;
  }
  return mergedGridPositions;
}

/**
 * Execute a move on the grid in the given direction.
 * This is the core game logic: slide tiles, merge equal neighbours, calculate score.
 * Returns a new grid; does NOT mutate the input.
 *
 * @param {Array<Array<{value:number}|null>} grid - The current game grid.
 * @param {string} direction - One of Direction.UP/DOWN/LEFT/RIGHT.
 * @returns {{ grid: Array, score: number, moved: boolean, mergedPositions: Array<{row:number,col:number}> }}
 */
export function moveGrid(grid, direction) {
  // Deep copy to avoid mutating input
  const newGrid = cloneGrid(grid);
  let totalScore = 0;
  let anyMoved = false;
  const allMergedPositions = [];

  const count = direction === Direction.LEFT || direction === Direction.RIGHT
    ? GRID_SIZE  // iterate rows
    : GRID_SIZE; // iterate columns

  for (let i = 0; i < count; i++) {
    const line = extractLine(newGrid, i, direction);
    const { result, score, moved, mergedPositions } = processLine(line);

    // Tag merged tiles for the writeLine function
    for (const pos of mergedPositions) {
      if (result[pos] !== null) {
        result[pos] = { ...result[pos], _merged: true };
      }
    }

    const gridMerged = writeLine(newGrid, result, i, direction);

    totalScore += score;
    if (moved) anyMoved = true;
    allMergedPositions.push(...gridMerged);
  }

  return {
    grid: newGrid,
    score: totalScore,
    moved: anyMoved,
    mergedPositions: allMergedPositions,
  };
}

/**
 * Check if any move is possible on the grid.
 * A move is possible if there is at least one empty cell
 * or at least one pair of adjacent tiles with the same value.
 * @param {Array<Array<{value:number}|null>} grid - The game grid.
 * @returns {boolean} True if at least one move is possible.
 */
export function canMove(grid) {
  // Check for empty cells
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c] === null) return true;
    }
  }
  // Check for adjacent equal values
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const val = grid[r][c].value;
      // Check right neighbour
      if (c + 1 < GRID_SIZE && grid[r][c + 1].value === val) return true;
      // Check bottom neighbour
      if (r + 1 < GRID_SIZE && grid[r + 1][c].value === val) return true;
    }
  }
  return false;
}

/**
 * Check if any tile has the specified target value.
 * @param {Array<Array<{value:number}|null>} grid - The game grid.
 * @param {number} targetValue - The value to search for.
 * @returns {boolean} True if a tile with the target value exists.
 */
export function hasValue(grid, targetValue) {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c] !== null && grid[r][c].value === targetValue) {
        return true;
      }
    }
  }
  return false;
}

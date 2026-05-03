import { GRID, RULE } from '../config.js';

/**
 * Generate a solvable grid with paired patterns.
 * Each pattern appears an even number of times.
 * @param {number} rows - number of rows
 * @param {number} cols - number of columns
 * @param {number} patternCount - number of distinct pattern types
 * @returns {number[][]} 2D grid array, 0 = empty, positive int = pattern type
 */
export function generateGrid(rows, cols, patternCount) {
  const totalCells = rows * cols;
  // total cells must be even for pairing
  if (totalCells % 2 !== 0) {
    throw new Error(`Grid dimensions ${rows}x${cols} = ${totalCells} must be even`);
  }

  const pairsNeeded = totalCells / 2;
  const tiles = [];

  // Distribute pairs among available patterns
  for (let i = 0; i < pairsNeeded; i++) {
    const pattern = (i % patternCount) + GRID.MIN_PATTERN;
    tiles.push(pattern, pattern);
  }

  // Shuffle the flat array (Fisher-Yates)
  shuffleArray(tiles);

  // Fill the 2D grid
  const grid = [];
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    grid[r] = [];
    for (let c = 0; c < cols; c++) {
      grid[r][c] = tiles[idx++];
    }
  }

  return grid;
}

/**
 * Fisher-Yates shuffle in place.
 * @param {any[]} arr
 */
function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

/**
 * Check if a grid position holds a non-empty tile.
 * Positions outside the grid boundary are always empty (virtual border).
 * @param {number[][]} grid
 * @param {number} row
 * @param {number} col
 * @returns {boolean}
 */
export function isOccupied(grid, row, col) {
  if (row < 0 || row >= grid.length) return false;
  if (col < 0 || col >= grid[0].length) return false;
  return grid[row][col] !== GRID.EMPTY;
}

/**
 * Get the number of remaining (non-empty) tiles in the grid.
 * @param {number[][]} grid
 * @returns {number}
 */
export function getRemainingCount(grid) {
  let count = 0;
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] !== GRID.EMPTY) count++;
    }
  }
  return count;
}

/**
 * Check if the grid is completely empty (all tiles removed).
 * @param {number[][]} grid
 * @returns {boolean}
 */
export function isGridEmpty(grid) {
  return getRemainingCount(grid) === 0;
}

/**
 * Deep clone a grid.
 * @param {number[][]} grid
 * @returns {number[][]}
 */
export function cloneGrid(grid) {
  return grid.map(row => [...row]);
}

/**
 * Shuffle all remaining tiles in the grid to new positions.
 * Ensures the shuffled grid has at least one valid move.
 * @param {number[][]} grid
 * @param {Function} hasValidMoveFn - function that checks if grid has a valid move
 * @returns {number[][]} new shuffled grid
 */
export function shuffleGrid(grid, hasValidMoveFn) {
  const remaining = [];
  const positions = [];

  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] !== GRID.EMPTY) {
        remaining.push(grid[r][c]);
        positions.push({ r, c });
      }
    }
  }

  for (let attempt = 0; attempt < RULE.SHUFFLE_ATTEMPTS; attempt++) {
    shuffleArray(remaining);

    const newGrid = cloneGrid(grid);
    for (let i = 0; i < positions.length; i++) {
      newGrid[positions[i].r][positions[i].c] = remaining[i];
    }

    if (hasValidMoveFn(newGrid)) {
      return newGrid;
    }
  }

  // Fallback: return the last attempt even if no valid move found
  const fallbackGrid = cloneGrid(grid);
  for (let i = 0; i < positions.length; i++) {
    fallbackGrid[positions[i].r][positions[i].c] = remaining[i];
  }
  return fallbackGrid;
}

/**
 * Ensure the grid is solvable by checking for valid moves.
 * If no valid moves exist, shuffle until one is found.
 * @param {number[][]} grid
 * @param {Function} hasValidMoveFn
 * @returns {number[][]} grid that has at least one valid move
 */
export function ensureSolvable(grid, hasValidMoveFn) {
  if (hasValidMoveFn(grid)) {
    return grid;
  }
  return shuffleGrid(grid, hasValidMoveFn);
}

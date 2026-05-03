import { GRID, RULE } from '../config.js';

/**
 * Check if a cell is clear (empty or outside grid boundaries).
 * Outside the grid boundary is always clear (virtual border for edge wrapping).
 * @param {number[][]} grid
 * @param {number} row
 * @param {number} col
 * @returns {boolean}
 */
function isCellClear(grid, row, col) {
  if (row < 0 || row >= grid.length) return true;
  if (col < 0 || col >= grid[0].length) return true;
  return grid[row][col] === GRID.EMPTY;
}

/**
 * Check if a straight horizontal line between two columns on the same row is clear.
 * Excludes the endpoints themselves.
 * @param {number[][]} grid
 * @param {number} row
 * @param {number} col1
 * @param {number} col2
 * @returns {boolean}
 */
function isHorizontalClear(grid, row, col1, col2) {
  const minC = Math.min(col1, col2);
  const maxC = Math.max(col1, col2);
  for (let c = minC + 1; c < maxC; c++) {
    if (!isCellClear(grid, row, c)) return false;
  }
  return true;
}

/**
 * Check if a straight vertical line between two rows on the same column is clear.
 * Excludes the endpoints themselves.
 * @param {number[][]} grid
 * @param {number} col
 * @param {number} row1
 * @param {number} row2
 * @returns {boolean}
 */
function isVerticalClear(grid, col, row1, row2) {
  const minR = Math.min(row1, row2);
  const maxR = Math.max(row1, row2);
  for (let r = minR + 1; r < maxR; r++) {
    if (!isCellClear(grid, r, col)) return false;
  }
  return true;
}

/**
 * Try to find a straight-line path (0 turns) between two positions.
 * @param {number[][]} grid
 * @param {{row: number, col: number}} posA
 * @param {{row: number, col: number}} posB
 * @returns {{row: number, col: number}[] | null} path or null
 */
function checkStraight(grid, posA, posB) {
  // Same row
  if (posA.row === posB.row) {
    if (isHorizontalClear(grid, posA.row, posA.col, posB.col)) {
      return [posA, posB];
    }
  }
  // Same column
  if (posA.col === posB.col) {
    if (isVerticalClear(grid, posA.col, posA.row, posB.row)) {
      return [posA, posB];
    }
  }
  return null;
}

/**
 * Try to find a 1-turn path between two positions.
 * The corner point is at (posA.row, posB.col) or (posB.row, posA.col).
 * @param {number[][]} grid
 * @param {{row: number, col: number}} posA
 * @param {{row: number, col: number}} posB
 * @returns {{row: number, col: number}[] | null}
 */
function checkOneCorner(grid, posA, posB) {
  // Corner at (posA.row, posB.col)
  const corner1 = { row: posA.row, col: posB.col };
  if (isCellClear(grid, corner1.row, corner1.col)) {
    if (isHorizontalClear(grid, posA.row, posA.col, corner1.col) &&
        isVerticalClear(grid, corner1.col, corner1.row, posB.row)) {
      return [posA, corner1, posB];
    }
  }

  // Corner at (posB.row, posA.col)
  const corner2 = { row: posB.row, col: posA.col };
  if (isCellClear(grid, corner2.row, corner2.col)) {
    if (isVerticalClear(grid, corner2.col, corner2.row, posA.row) &&
        isHorizontalClear(grid, corner2.row, corner2.col, posB.col)) {
      return [posA, corner2, posB];
    }
  }

  return null;
}

/**
 * Try to find a 2-turn path between two positions.
 * Scan all possible horizontal and vertical lines that form a 2-turn route.
 * Extends search into virtual border area outside the grid.
 * @param {number[][]} grid
 * @param {{row: number, col: number}} posA
 * @param {{row: number, col: number}} posB
 * @returns {{row: number, col: number}[] | null}
 */
function checkTwoCorner(grid, posA, posB) {
  const rows = grid.length;
  const cols = grid[0].length;
  // Virtual border range: -1 to rows (vertical), -1 to cols (horizontal)
  const minRow = -1;
  const maxRow = rows;
  const minCol = -1;
  const maxCol = cols;

  // Strategy 1: Vertical scan -- find an intermediate column c
  // Path: posA -> (posA.row, c) -> (posB.row, c) -> posB
  for (let c = minCol; c <= maxCol; c++) {
    if (c === posA.col && c === posB.col) continue; // would be straight line
    const corner1 = { row: posA.row, col: c };
    const corner2 = { row: posB.row, col: c };

    // Both corners must be clear (or be one of the endpoints)
    const c1Clear = isCellClear(grid, corner1.row, corner1.col);
    const c2Clear = isCellClear(grid, corner2.row, corner2.col);
    if (!c1Clear || !c2Clear) continue;

    // Check the three segments
    if (isHorizontalClear(grid, posA.row, posA.col, c) &&
        isVerticalClear(grid, c, posA.row, posB.row) &&
        isHorizontalClear(grid, posB.row, c, posB.col)) {
      return [posA, corner1, corner2, posB];
    }
  }

  // Strategy 2: Horizontal scan -- find an intermediate row r
  // Path: posA -> (r, posA.col) -> (r, posB.col) -> posB
  for (let r = minRow; r <= maxRow; r++) {
    if (r === posA.row && r === posB.row) continue; // would be straight line
    const corner1 = { row: r, col: posA.col };
    const corner2 = { row: r, col: posB.col };

    const c1Clear = isCellClear(grid, corner1.row, corner1.col);
    const c2Clear = isCellClear(grid, corner2.row, corner2.col);
    if (!c1Clear || !c2Clear) continue;

    if (isVerticalClear(grid, posA.col, posA.row, r) &&
        isHorizontalClear(grid, r, posA.col, posB.col) &&
        isVerticalClear(grid, posB.col, r, posB.row)) {
      return [posA, corner1, corner2, posB];
    }
  }

  return null;
}

/**
 * Find a connecting path between two positions with at most 2 turns.
 * Tries straight, 1-turn, then 2-turn paths in order.
 * @param {number[][]} grid
 * @param {{row: number, col: number}} posA
 * @param {{row: number, col: number}} posB
 * @returns {{row: number, col: number}[] | null} path array including endpoints, or null
 */
export function findPath(grid, posA, posB) {
  // Both positions must have the same non-empty pattern
  if (grid[posA.row][posA.col] === GRID.EMPTY) return null;
  if (grid[posB.row][posB.col] === GRID.EMPTY) return null;
  if (grid[posA.row][posA.col] !== grid[posB.row][posB.col]) return null;
  // Same position check
  if (posA.row === posB.row && posA.col === posB.col) return null;

  // Try 0 turns
  const straight = checkStraight(grid, posA, posB);
  if (straight) return straight;

  // Try 1 turn
  const oneCorner = checkOneCorner(grid, posA, posB);
  if (oneCorner) return oneCorner;

  // Try 2 turns
  const twoCorner = checkTwoCorner(grid, posA, posB);
  if (twoCorner) return twoCorner;

  return null;
}

/**
 * Check if the grid has any valid move (a pair that can be connected).
 * @param {number[][]} grid
 * @returns {boolean}
 */
export function hasValidMove(grid) {
  const tiles = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] !== GRID.EMPTY) {
        tiles.push({ row: r, col: c, type: grid[r][c] });
      }
    }
  }

  // Group by type
  const groups = new Map();
  for (const tile of tiles) {
    if (!groups.has(tile.type)) {
      groups.set(tile.type, []);
    }
    groups.get(tile.type).push({ row: tile.row, col: tile.col });
  }

  // Check each pair within same type
  for (const [, positions] of groups) {
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        if (findPath(grid, positions[i], positions[j])) {
          return true;
        }
      }
    }
  }

  return false;
}

/**
 * Find a hint pair -- any valid connectable pair on the grid.
 * @param {number[][]} grid
 * @returns {{ posA: {row:number,col:number}, posB: {row:number,col:number}, path: {row:number,col:number}[] } | null}
 */
export function findHint(grid) {
  const tiles = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] !== GRID.EMPTY) {
        tiles.push({ row: r, col: c, type: grid[r][c] });
      }
    }
  }

  const groups = new Map();
  for (const tile of tiles) {
    if (!groups.has(tile.type)) {
      groups.set(tile.type, []);
    }
    groups.get(tile.type).push({ row: tile.row, col: tile.col });
  }

  for (const [, positions] of groups) {
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        const path = findPath(grid, positions[i], positions[j]);
        if (path) {
          return { posA: positions[i], posB: positions[j], path };
        }
      }
    }
  }

  return null;
}

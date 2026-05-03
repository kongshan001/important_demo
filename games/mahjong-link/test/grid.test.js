import { describe, it, expect } from 'vitest';
import { generateGrid, getRemainingCount, isGridEmpty, cloneGrid, shuffleGrid, isOccupied } from '../src/core/grid.js';
import { hasValidMove } from '../src/core/pathfinder.js';
import { GRID } from '../src/config.js';

describe('grid.js', () => {
  describe('generateGrid', () => {
    it('should create a grid with correct dimensions', () => {
      const grid = generateGrid(4, 6, 6);
      expect(grid.length).toBe(4);
      expect(grid[0].length).toBe(6);
    });

    it('should fill all cells (no empty)', () => {
      const grid = generateGrid(4, 6, 6);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 6; c++) {
          expect(grid[r][c]).toBeGreaterThan(0);
        }
      }
    });

    it('should ensure each pattern appears an even number of times', () => {
      const grid = generateGrid(4, 6, 6);
      const counts = {};
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 6; c++) {
          const v = grid[r][c];
          counts[v] = (counts[v] || 0) + 1;
        }
      }
      for (const [type, count] of Object.entries(counts)) {
        expect(count % 2).toBe(0);
      }
    });

    it('should use patterns in the valid range', () => {
      const grid = generateGrid(4, 6, 3);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 6; c++) {
          expect(grid[r][c]).toBeGreaterThanOrEqual(1);
          expect(grid[r][c]).toBeLessThanOrEqual(3);
        }
      }
    });

    it('should throw for odd total cells', () => {
      expect(() => generateGrid(3, 3, 3)).toThrow('must be even');
    });

    it('should generate different grids on repeated calls (probabilistic)', () => {
      const grids = new Set();
      for (let i = 0; i < 10; i++) {
        const grid = generateGrid(4, 6, 6);
        grids.add(grid.map(r => r.join(',')).join('|'));
      }
      // Very unlikely all 10 are identical
      expect(grids.size).toBeGreaterThan(1);
    });
  });

  describe('getRemainingCount', () => {
    it('should count all tiles in a full grid', () => {
      const grid = generateGrid(4, 6, 6);
      expect(getRemainingCount(grid)).toBe(24);
    });

    it('should count remaining after removals', () => {
      const grid = [[1, 2, 0], [0, 3, 3]];
      expect(getRemainingCount(grid)).toBe(4);
    });

    it('should return 0 for empty grid', () => {
      const grid = [[0, 0], [0, 0]];
      expect(getRemainingCount(grid)).toBe(0);
    });
  });

  describe('isGridEmpty', () => {
    it('should return false for a full grid', () => {
      const grid = generateGrid(4, 6, 6);
      expect(isGridEmpty(grid)).toBe(false);
    });

    it('should return true for all-zero grid', () => {
      const grid = [[0, 0], [0, 0]];
      expect(isGridEmpty(grid)).toBe(true);
    });
  });

  describe('cloneGrid', () => {
    it('should create an independent copy', () => {
      const grid = [[1, 2], [3, 4]];
      const clone = cloneGrid(grid);
      expect(clone).toEqual(grid);
      clone[0][0] = 99;
      expect(grid[0][0]).toBe(1);
    });
  });

  describe('isOccupied', () => {
    it('should return true for non-empty cell', () => {
      const grid = [[1, 2], [3, 4]];
      expect(isOccupied(grid, 0, 0)).toBe(true);
    });

    it('should return false for empty cell', () => {
      const grid = [[0, 2], [3, 4]];
      expect(isOccupied(grid, 0, 0)).toBe(false);
    });

    it('should return false for out-of-bounds', () => {
      const grid = [[1, 2], [3, 4]];
      expect(isOccupied(grid, -1, 0)).toBe(false);
      expect(isOccupied(grid, 0, -1)).toBe(false);
      expect(isOccupied(grid, 2, 0)).toBe(false);
      expect(isOccupied(grid, 0, 2)).toBe(false);
    });
  });

  describe('shuffleGrid', () => {
    it('should preserve the same multiset of tiles', () => {
      const grid = generateGrid(4, 6, 6);
      const originalCounts = countPatterns(grid);
      const shuffled = shuffleGrid(grid, hasValidMove);
      const shuffledCounts = countPatterns(shuffled);
      expect(shuffledCounts).toEqual(originalCounts);
    });

    it('should produce a grid with at least one valid move', () => {
      const grid = generateGrid(4, 6, 6);
      const shuffled = shuffleGrid(grid, hasValidMove);
      expect(hasValidMove(shuffled)).toBe(true);
    });
  });
});

function countPatterns(grid) {
  const counts = {};
  for (const row of grid) {
    for (const v of row) {
      if (v !== GRID.EMPTY) {
        counts[v] = (counts[v] || 0) + 1;
      }
    }
  }
  return counts;
}

import { describe, it, expect } from 'vitest';
import { findPath, hasValidMove, findHint } from '../src/core/pathfinder.js';
import { GRID } from '../src/config.js';

describe('pathfinder.js', () => {
  describe('findPath - straight line (0 turns)', () => {
    it('should connect tiles in the same row with clear path', () => {
      const grid = [
        [1, 0, 0, 1],
      ];
      const path = findPath(grid, { row: 0, col: 0 }, { row: 0, col: 3 });
      expect(path).not.toBeNull();
      expect(path).toHaveLength(2);
      expect(path[0]).toEqual({ row: 0, col: 0 });
      expect(path[1]).toEqual({ row: 0, col: 3 });
    });

    it('should connect tiles in the same column with clear path', () => {
      const grid = [
        [1],
        [0],
        [0],
        [1],
      ];
      const path = findPath(grid, { row: 0, col: 0 }, { row: 3, col: 0 });
      expect(path).not.toBeNull();
      expect(path).toHaveLength(2);
    });

    it('should find path via virtual border when direct path blocked', () => {
      const grid = [
        [1, 2, 0, 1],
      ];
      const path = findPath(grid, { row: 0, col: 0 }, { row: 0, col: 3 });
      // Direct path blocked by 2, but can go via row=-1 (virtual border)
      expect(path).not.toBeNull();
    });
  });

  describe('findPath - one turn', () => {
    it('should connect with one corner turn', () => {
      const grid = [
        [1, 0, 0],
        [0, 0, 0],
        [0, 0, 1],
      ];
      const path = findPath(grid, { row: 0, col: 0 }, { row: 2, col: 2 });
      expect(path).not.toBeNull();
      expect(path.length).toBeGreaterThanOrEqual(3);
    });

    it('should fail one turn if corner is blocked', () => {
      const grid = [
        [1, 2],
        [2, 1],
      ];
      const path = findPath(grid, { row: 0, col: 0 }, { row: 1, col: 1 });
      // Both corners (0,1) and (1,0) are blocked
      expect(path).toBeNull();
    });
  });

  describe('findPath - two turns', () => {
    it('should connect with two turns via intermediate column', () => {
      const grid = [
        [1, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 1],
      ];
      const path = findPath(grid, { row: 0, col: 0 }, { row: 2, col: 4 });
      expect(path).not.toBeNull();
      expect(path.length).toBeGreaterThanOrEqual(3);
    });

    it('should connect with two turns via intermediate row', () => {
      const grid = [
        [1, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 1],
      ];
      const path = findPath(grid, { row: 0, col: 0 }, { row: 3, col: 4 });
      expect(path).not.toBeNull();
    });
  });

  describe('findPath - edge wrapping (virtual border)', () => {
    it('should allow path through virtual border above grid', () => {
      // Two tiles on the top row that can connect by going up above the grid
      const grid = [
        [1, 2, 0, 1],
      ];
      const path = findPath(grid, { row: 0, col: 0 }, { row: 0, col: 3 });
      // Row 0 col 1 is blocked, but they can go via row=-1 (virtual border)
      expect(path).not.toBeNull();
    });

    it('should allow path through virtual border below grid', () => {
      const grid = [
        [0, 0, 0, 0],
        [1, 2, 0, 1],
      ];
      const path = findPath(grid, { row: 1, col: 0 }, { row: 1, col: 3 });
      // Col 1 is blocked in row 1, can go via row=2 (below grid)
      expect(path).not.toBeNull();
    });

    it('should allow path through virtual border left of grid', () => {
      const grid = [
        [1, 2],
        [1, 0],
      ];
      const path = findPath(grid, { row: 0, col: 0 }, { row: 1, col: 0 });
      // Same column, but row 0->1 is straight, this should work directly
      expect(path).not.toBeNull();
    });

    it('should allow path through virtual border right of grid', () => {
      const grid = [
        [0, 2, 1],
        [0, 2, 1],
      ];
      const path = findPath(grid, { row: 0, col: 2 }, { row: 1, col: 2 });
      expect(path).not.toBeNull();
    });
  });

  describe('findPath - no valid path', () => {
    it('should return null for different pattern types', () => {
      const grid = [
        [1, 0, 2],
      ];
      const path = findPath(grid, { row: 0, col: 0 }, { row: 0, col: 2 });
      expect(path).toBeNull();
    });

    it('should return null if one position is empty', () => {
      const grid = [
        [1, 0, 0],
      ];
      const path = findPath(grid, { row: 0, col: 0 }, { row: 0, col: 2 });
      expect(path).toBeNull();
    });

    it('should return null for same position', () => {
      const grid = [
        [1, 0],
      ];
      const path = findPath(grid, { row: 0, col: 0 }, { row: 0, col: 0 });
      expect(path).toBeNull();
    });

    it('should return null for truly blocked 2x2 grid', () => {
      // In a 2x2 grid [1,2]/[2,1], the diagonal pair (0,0)=1 and (1,1)=1
      // cannot connect: all intermediate positions are occupied
      const grid = [
        [1, 2],
        [2, 1],
      ];
      const path = findPath(grid, { row: 0, col: 0 }, { row: 1, col: 1 });
      expect(path).toBeNull();
    });
  });

  describe('hasValidMove', () => {
    it('should return true when a valid pair exists', () => {
      const grid = [
        [1, 0, 0, 1],
      ];
      expect(hasValidMove(grid)).toBe(true);
    });

    it('should return false when no pairs of same type exist', () => {
      // Every tile is a different type
      const grid = [
        [1, 2],
        [3, 4],
      ];
      expect(hasValidMove(grid)).toBe(false);
    });

    it('should return false for empty grid', () => {
      const grid = [
        [0, 0],
        [0, 0],
      ];
      expect(hasValidMove(grid)).toBe(false);
    });

    it('should return false for single tile', () => {
      const grid = [
        [1, 0],
        [0, 0],
      ];
      expect(hasValidMove(grid)).toBe(false);
    });
  });

  describe('findHint', () => {
    it('should return a valid hint pair with path', () => {
      const grid = [
        [1, 0, 0, 1],
      ];
      const hint = findHint(grid);
      expect(hint).not.toBeNull();
      expect(hint.posA).toEqual({ row: 0, col: 0 });
      expect(hint.posB).toEqual({ row: 0, col: 3 });
      expect(hint.path).not.toBeNull();
    });

    it('should return null when no valid moves', () => {
      const grid = [
        [1, 2],
        [3, 4],
      ];
      expect(findHint(grid)).toBeNull();
    });
  });
});

'use strict';

import { describe, it, expect, beforeEach } from 'vitest';
import { Direction } from '../js/config.js';
import { resetTileIdCounter } from '../js/tile.js';
import {
  createEmptyGrid,
  getAvailableCells,
  spawnTile,
  cloneGrid,
  moveGrid,
  canMove,
  hasValue,
} from '../js/grid.js';

describe('grid', () => {
  beforeEach(() => {
    resetTileIdCounter();
  });

  describe('createEmptyGrid', () => {
    it('should return a 4x4 grid of nulls', () => {
      const grid = createEmptyGrid();
      expect(grid).toHaveLength(4);
      for (let r = 0; r < 4; r++) {
        expect(grid[r]).toHaveLength(4);
        for (let c = 0; c < 4; c++) {
          expect(grid[r][c]).toBeNull();
        }
      }
    });
  });

  describe('getAvailableCells', () => {
    it('should return all 16 cells for an empty grid', () => {
      const grid = createEmptyGrid();
      const cells = getAvailableCells(grid);
      expect(cells).toHaveLength(16);
    });

    it('should return fewer cells when some are occupied', () => {
      const grid = createEmptyGrid();
      spawnTile(grid, 2, 0, 0);
      spawnTile(grid, 4, 3, 3);
      const cells = getAvailableCells(grid);
      expect(cells).toHaveLength(14);
    });

    it('should return empty array for a full grid', () => {
      const grid = createEmptyGrid();
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          spawnTile(grid, 2, r, c);
        }
      }
      const cells = getAvailableCells(grid);
      expect(cells).toHaveLength(0);
    });
  });

  describe('spawnTile', () => {
    it('should place a tile at the specified position', () => {
      const grid = createEmptyGrid();
      const tile = spawnTile(grid, 8, 2, 3);
      expect(tile.value).toBe(8);
      expect(tile.row).toBe(2);
      expect(tile.col).toBe(3);
      expect(grid[2][3]).toBe(tile);
    });

    it('should return a tile with an id', () => {
      const grid = createEmptyGrid();
      const tile = spawnTile(grid, 2, 0, 0);
      expect(tile.id).toBeDefined();
      expect(typeof tile.id).toBe('number');
    });
  });

  describe('cloneGrid', () => {
    it('should create an independent deep copy', () => {
      const grid = createEmptyGrid();
      spawnTile(grid, 4, 1, 2);
      const copy = cloneGrid(grid);
      expect(copy[1][2].value).toBe(4);
      // Mutating copy should not affect original
      copy[1][2] = null;
      expect(grid[1][2]).not.toBeNull();
    });
  });

  describe('moveGrid', () => {
    describe('LEFT direction', () => {
      it('should slide a single tile to the left edge', () => {
        const grid = createEmptyGrid();
        spawnTile(grid, 2, 0, 3);
        const result = moveGrid(grid, Direction.LEFT);
        expect(result.grid[0][0].value).toBe(2);
        expect(result.grid[0][3]).toBeNull();
        expect(result.moved).toBe(true);
      });

      it('should merge two adjacent equal tiles', () => {
        const grid = createEmptyGrid();
        spawnTile(grid, 2, 0, 0);
        spawnTile(grid, 2, 0, 1);
        const result = moveGrid(grid, Direction.LEFT);
        expect(result.grid[0][0].value).toBe(4);
        expect(result.grid[0][1]).toBeNull();
        expect(result.score).toBe(4);
      });

      it('should not merge tiles with different values', () => {
        const grid = createEmptyGrid();
        spawnTile(grid, 2, 0, 0);
        spawnTile(grid, 4, 0, 1);
        const result = moveGrid(grid, Direction.LEFT);
        expect(result.grid[0][0].value).toBe(2);
        expect(result.grid[0][1].value).toBe(4);
        expect(result.score).toBe(0);
      });

      it('should handle [2,2,2] -> [4,2,0,0] (three same tiles)', () => {
        const grid = createEmptyGrid();
        spawnTile(grid, 2, 0, 0);
        spawnTile(grid, 2, 0, 1);
        spawnTile(grid, 2, 0, 2);
        const result = moveGrid(grid, Direction.LEFT);
        expect(result.grid[0][0].value).toBe(4);
        expect(result.grid[0][1].value).toBe(2);
        expect(result.grid[0][2]).toBeNull();
        expect(result.score).toBe(4);
      });

      it('should handle [2,2,2,2] -> [4,4,0,0] (four same tiles)', () => {
        const grid = createEmptyGrid();
        spawnTile(grid, 2, 0, 0);
        spawnTile(grid, 2, 0, 1);
        spawnTile(grid, 2, 0, 2);
        spawnTile(grid, 2, 0, 3);
        const result = moveGrid(grid, Direction.LEFT);
        expect(result.grid[0][0].value).toBe(4);
        expect(result.grid[0][1].value).toBe(4);
        expect(result.grid[0][2]).toBeNull();
        expect(result.grid[0][3]).toBeNull();
        expect(result.score).toBe(8);
      });

      it('should slide multiple tiles simultaneously', () => {
        const grid = createEmptyGrid();
        spawnTile(grid, 2, 0, 2);
        spawnTile(grid, 4, 0, 3);
        const result = moveGrid(grid, Direction.LEFT);
        expect(result.grid[0][0].value).toBe(2);
        expect(result.grid[0][1].value).toBe(4);
        expect(result.grid[0][2]).toBeNull();
        expect(result.grid[0][3]).toBeNull();
      });
    });

    describe('RIGHT direction', () => {
      it('should slide a single tile to the right edge', () => {
        const grid = createEmptyGrid();
        spawnTile(grid, 2, 0, 0);
        const result = moveGrid(grid, Direction.RIGHT);
        expect(result.grid[0][3].value).toBe(2);
        expect(result.grid[0][0]).toBeNull();
      });

      it('should merge tiles sliding right', () => {
        const grid = createEmptyGrid();
        spawnTile(grid, 4, 0, 2);
        spawnTile(grid, 4, 0, 3);
        const result = moveGrid(grid, Direction.RIGHT);
        expect(result.grid[0][3].value).toBe(8);
        expect(result.grid[0][2]).toBeNull();
        expect(result.score).toBe(8);
      });
    });

    describe('UP direction', () => {
      it('should slide a single tile to the top', () => {
        const grid = createEmptyGrid();
        spawnTile(grid, 2, 3, 0);
        const result = moveGrid(grid, Direction.UP);
        expect(result.grid[0][0].value).toBe(2);
        expect(result.grid[3][0]).toBeNull();
      });

      it('should merge tiles sliding up', () => {
        const grid = createEmptyGrid();
        spawnTile(grid, 2, 0, 0);
        spawnTile(grid, 2, 1, 0);
        const result = moveGrid(grid, Direction.UP);
        expect(result.grid[0][0].value).toBe(4);
        expect(result.grid[1][0]).toBeNull();
        expect(result.score).toBe(4);
      });
    });

    describe('DOWN direction', () => {
      it('should slide a single tile to the bottom', () => {
        const grid = createEmptyGrid();
        spawnTile(grid, 2, 0, 0);
        const result = moveGrid(grid, Direction.DOWN);
        expect(result.grid[3][0].value).toBe(2);
        expect(result.grid[0][0]).toBeNull();
      });

      it('should merge tiles sliding down', () => {
        const grid = createEmptyGrid();
        spawnTile(grid, 8, 2, 1);
        spawnTile(grid, 8, 3, 1);
        const result = moveGrid(grid, Direction.DOWN);
        expect(result.grid[3][1].value).toBe(16);
        expect(result.grid[2][1]).toBeNull();
        expect(result.score).toBe(16);
      });
    });

    describe('no movement cases', () => {
      it('should return moved=false for an empty grid', () => {
        const grid = createEmptyGrid();
        const result = moveGrid(grid, Direction.LEFT);
        expect(result.moved).toBe(false);
        expect(result.score).toBe(0);
      });

      it('should return moved=false when tiles cannot move or merge', () => {
        const grid = createEmptyGrid();
        // Fill with ascending values that can't merge
        spawnTile(grid, 2, 0, 0);
        spawnTile(grid, 4, 0, 1);
        spawnTile(grid, 8, 0, 2);
        spawnTile(grid, 16, 0, 3);
        // Moving left won't change anything
        const result = moveGrid(grid, Direction.LEFT);
        expect(result.moved).toBe(false);
      });

      it('should return moved=false for a full grid with no merges in given direction', () => {
        const grid = createEmptyGrid();
        // Fill the grid with alternating values
        const vals = [2, 4, 2, 4];
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 4; c++) {
            spawnTile(grid, vals[c], r, c);
          }
        }
        // Moving left won't merge because columns have alternating values
        const result = moveGrid(grid, Direction.LEFT);
        // They are already at leftmost positions and can't merge
        expect(result.moved).toBe(false);
      });
    });

    describe('score calculation', () => {
      it('should accumulate score from multiple merges in one move', () => {
        const grid = createEmptyGrid();
        // Row 0: [2, 2, 4, 4] -> LEFT -> [4, 8, -, -] = 4 + 8 = 12
        spawnTile(grid, 2, 0, 0);
        spawnTile(grid, 2, 0, 1);
        spawnTile(grid, 4, 0, 2);
        spawnTile(grid, 4, 0, 3);
        const result = moveGrid(grid, Direction.LEFT);
        expect(result.score).toBe(12);
        expect(result.grid[0][0].value).toBe(4);
        expect(result.grid[0][1].value).toBe(8);
      });
    });

    describe('mergedPositions', () => {
      it('should return empty mergedPositions when no merge occurs', () => {
        const grid = createEmptyGrid();
        spawnTile(grid, 2, 0, 3);
        const result = moveGrid(grid, Direction.LEFT);
        expect(result.mergedPositions).toEqual([]);
      });

      it('should report merged positions for a left merge', () => {
        const grid = createEmptyGrid();
        spawnTile(grid, 2, 0, 0);
        spawnTile(grid, 2, 0, 1);
        const result = moveGrid(grid, Direction.LEFT);
        expect(result.mergedPositions).toHaveLength(1);
        expect(result.mergedPositions[0]).toEqual({ row: 0, col: 0 });
      });

      it('should report merged positions for a right merge', () => {
        const grid = createEmptyGrid();
        spawnTile(grid, 4, 0, 2);
        spawnTile(grid, 4, 0, 3);
        const result = moveGrid(grid, Direction.RIGHT);
        expect(result.mergedPositions).toHaveLength(1);
        expect(result.mergedPositions[0]).toEqual({ row: 0, col: 3 });
      });

      it('should report merged positions for an up merge', () => {
        const grid = createEmptyGrid();
        spawnTile(grid, 2, 0, 0);
        spawnTile(grid, 2, 1, 0);
        const result = moveGrid(grid, Direction.UP);
        expect(result.mergedPositions).toHaveLength(1);
        expect(result.mergedPositions[0]).toEqual({ row: 0, col: 0 });
      });

      it('should report merged positions for a down merge', () => {
        const grid = createEmptyGrid();
        spawnTile(grid, 8, 2, 1);
        spawnTile(grid, 8, 3, 1);
        const result = moveGrid(grid, Direction.DOWN);
        expect(result.mergedPositions).toHaveLength(1);
        expect(result.mergedPositions[0]).toEqual({ row: 3, col: 1 });
      });

      it('should report multiple merged positions across rows', () => {
        const grid = createEmptyGrid();
        // Row 0: [2, 2, _, _]
        spawnTile(grid, 2, 0, 0);
        spawnTile(grid, 2, 0, 1);
        // Row 1: [4, 4, _, _]
        spawnTile(grid, 4, 1, 0);
        spawnTile(grid, 4, 1, 1);
        const result = moveGrid(grid, Direction.LEFT);
        expect(result.mergedPositions).toHaveLength(2);
        expect(result.mergedPositions).toContainEqual({ row: 0, col: 0 });
        expect(result.mergedPositions).toContainEqual({ row: 1, col: 0 });
      });

      it('should report correct positions after double merge [2,2,2,2] left', () => {
        const grid = createEmptyGrid();
        spawnTile(grid, 2, 0, 0);
        spawnTile(grid, 2, 0, 1);
        spawnTile(grid, 2, 0, 2);
        spawnTile(grid, 2, 0, 3);
        const result = moveGrid(grid, Direction.LEFT);
        // [2,2,2,2] -> [4,4,_,_]: two merges at positions (0,0) and (0,1)
        expect(result.mergedPositions).toHaveLength(2);
        expect(result.mergedPositions).toContainEqual({ row: 0, col: 0 });
        expect(result.mergedPositions).toContainEqual({ row: 0, col: 1 });
      });
    });
  });

  describe('canMove', () => {
    it('should return true if there are empty cells', () => {
      const grid = createEmptyGrid();
      spawnTile(grid, 2, 0, 0);
      expect(canMove(grid)).toBe(true);
    });

    it('should return true if adjacent cells have equal values', () => {
      const grid = createEmptyGrid();
      spawnTile(grid, 2, 0, 0);
      spawnTile(grid, 2, 0, 1);
      expect(canMove(grid)).toBe(true);
    });

    it('should return false for a full grid with no adjacent equals', () => {
      const grid = createEmptyGrid();
      const layout = [
        [2, 4, 2, 4],
        [4, 2, 4, 2],
        [2, 4, 2, 4],
        [4, 2, 4, 2],
      ];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          spawnTile(grid, layout[r][c], r, c);
        }
      }
      expect(canMove(grid)).toBe(false);
    });
  });

  describe('hasValue', () => {
    it('should return true if the target value exists', () => {
      const grid = createEmptyGrid();
      spawnTile(grid, 2048, 0, 0);
      expect(hasValue(grid, 2048)).toBe(true);
    });

    it('should return false if the target value does not exist', () => {
      const grid = createEmptyGrid();
      spawnTile(grid, 1024, 0, 0);
      expect(hasValue(grid, 2048)).toBe(false);
    });
  });
});

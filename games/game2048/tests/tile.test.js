'use strict';

import { describe, it, expect, beforeEach } from 'vitest';
import { createTile, canMerge, resetTileIdCounter, getNextTileId } from '../js/tile.js';

describe('tile', () => {
  beforeEach(() => {
    resetTileIdCounter();
  });

  describe('createTile', () => {
    it('should create a tile with the given value, row, and col', () => {
      const tile = createTile(2, 0, 1);
      expect(tile.value).toBe(2);
      expect(tile.row).toBe(0);
      expect(tile.col).toBe(1);
    });

    it('should assign a unique id to each tile', () => {
      const tile1 = createTile(2, 0, 0);
      const tile2 = createTile(4, 0, 1);
      expect(tile1.id).not.toBe(tile2.id);
      expect(tile1.id).toBe(1);
      expect(tile2.id).toBe(2);
    });

    it('should assign incrementing ids', () => {
      const tiles = [
        createTile(2, 0, 0),
        createTile(4, 0, 1),
        createTile(8, 0, 2),
      ];
      expect(tiles[0].id).toBeLessThan(tiles[1].id);
      expect(tiles[1].id).toBeLessThan(tiles[2].id);
    });
  });

  describe('canMerge', () => {
    it('should return true for two tiles with the same value', () => {
      const a = createTile(4, 0, 0);
      const b = createTile(4, 0, 1);
      expect(canMerge(a, b)).toBe(true);
    });

    it('should return false for tiles with different values', () => {
      const a = createTile(2, 0, 0);
      const b = createTile(4, 0, 1);
      expect(canMerge(a, b)).toBe(false);
    });

    it('should return false if either tile is null', () => {
      const a = createTile(2, 0, 0);
      expect(canMerge(a, null)).toBe(false);
      expect(canMerge(null, a)).toBe(false);
      expect(canMerge(null, null)).toBe(false);
    });
  });

  describe('resetTileIdCounter', () => {
    it('should reset the id counter to 1', () => {
      createTile(2, 0, 0);
      createTile(4, 0, 1);
      resetTileIdCounter();
      expect(getNextTileId()).toBe(1);
      const tile = createTile(8, 0, 0);
      expect(tile.id).toBe(1);
    });
  });
});

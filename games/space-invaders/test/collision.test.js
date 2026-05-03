/**
 * @fileoverview Tests for collision detection module.
 */

import { describe, it, expect } from 'vitest';
import {
  rectsOverlap,
  bulletHitsAlien,
  bulletHitsPlayer,
  bulletHitsShield,
  alienHitsPlayer,
  alienReachBottom,
} from '../src/core/collision.js';

describe('collision', () => {
  describe('rectsOverlap', () => {
    it('should return true for overlapping rectangles', () => {
      const a = { x: 0, y: 0, width: 10, height: 10 };
      const b = { x: 5, y: 5, width: 10, height: 10 };
      expect(rectsOverlap(a, b)).toBe(true);
    });

    it('should return false for non-overlapping rectangles', () => {
      const a = { x: 0, y: 0, width: 10, height: 10 };
      const b = { x: 20, y: 20, width: 10, height: 10 };
      expect(rectsOverlap(a, b)).toBe(false);
    });

    it('should return false for adjacent rectangles (touching edges)', () => {
      const a = { x: 0, y: 0, width: 10, height: 10 };
      const b = { x: 10, y: 0, width: 10, height: 10 };
      expect(rectsOverlap(a, b)).toBe(false);
    });

    it('should handle identical rectangles', () => {
      const a = { x: 5, y: 5, width: 10, height: 10 };
      expect(rectsOverlap(a, a)).toBe(true);
    });
  });

  describe('bulletHitsAlien', () => {
    it('should return true when bullet overlaps a living alien', () => {
      const bullet = { x: 50, y: 50, width: 3, height: 10 };
      const alien = { x: 45, y: 45, width: 28, height: 18, alive: true };
      expect(bulletHitsAlien(bullet, alien)).toBe(true);
    });

    it('should return false for a dead alien', () => {
      const bullet = { x: 50, y: 50, width: 3, height: 10 };
      const alien = { x: 45, y: 45, width: 28, height: 18, alive: false };
      expect(bulletHitsAlien(bullet, alien)).toBe(false);
    });

    it('should return false when no overlap', () => {
      const bullet = { x: 0, y: 0, width: 3, height: 10 };
      const alien = { x: 100, y: 100, width: 28, height: 18, alive: true };
      expect(bulletHitsAlien(bullet, alien)).toBe(false);
    });
  });

  describe('bulletHitsPlayer', () => {
    it('should return true when bullet overlaps player', () => {
      const bullet = { x: 200, y: 520, width: 3, height: 10 };
      const player = { x: 190, y: 510, width: 36, height: 24 };
      expect(bulletHitsPlayer(bullet, player)).toBe(true);
    });

    it('should return false when bullet misses player', () => {
      const bullet = { x: 100, y: 520, width: 3, height: 10 };
      const player = { x: 190, y: 510, width: 36, height: 24 };
      expect(bulletHitsPlayer(bullet, player)).toBe(false);
    });
  });

  describe('bulletHitsShield', () => {
    it('should return hit positions when bullet hits a shield block', () => {
      const shield = {
        x: 50,
        y: 400,
        blocks: [
          [1, 1, 1],
          [1, 1, 1],
          [1, 1, 1],
        ],
      };
      const bullet = { x: 53, y: 403, width: 3, height: 10 };
      const hits = bulletHitsShield(bullet, shield, 4);
      expect(hits.length).toBeGreaterThan(0);
    });

    it('should return empty array when bullet misses shield', () => {
      const shield = {
        x: 50,
        y: 400,
        blocks: [
          [1, 1, 1],
          [1, 1, 1],
        ],
      };
      const bullet = { x: 0, y: 0, width: 3, height: 10 };
      const hits = bulletHitsShield(bullet, shield, 4);
      expect(hits).toEqual([]);
    });

    it('should skip empty blocks', () => {
      const shield = {
        x: 50,
        y: 400,
        blocks: [
          [0, 0, 0],
          [0, 0, 0],
        ],
      };
      const bullet = { x: 52, y: 402, width: 3, height: 10 };
      const hits = bulletHitsShield(bullet, shield, 4);
      expect(hits).toEqual([]);
    });
  });

  describe('alienHitsPlayer', () => {
    it('should return true when alive alien overlaps player', () => {
      const alien = { x: 200, y: 510, width: 28, height: 18, alive: true };
      const player = { x: 190, y: 510, width: 36, height: 24 };
      expect(alienHitsPlayer(alien, player)).toBe(true);
    });

    it('should return false for dead alien', () => {
      const alien = { x: 200, y: 510, width: 28, height: 18, alive: false };
      const player = { x: 190, y: 510, width: 36, height: 24 };
      expect(alienHitsPlayer(alien, player)).toBe(false);
    });
  });

  describe('alienReachBottom', () => {
    it('should return true when any alive alien reaches bottom', () => {
      const aliens = [
        { y: 500, height: 20, alive: true },
      ];
      expect(alienReachBottom(aliens, 510)).toBe(true);
    });

    it('should return false when no alien has reached bottom', () => {
      const aliens = [
        { y: 200, height: 20, alive: true },
        { y: 250, height: 20, alive: true },
      ];
      expect(alienReachBottom(aliens, 510)).toBe(false);
    });

    it('should ignore dead aliens', () => {
      const aliens = [
        { y: 500, height: 20, alive: false },
      ];
      expect(alienReachBottom(aliens, 510)).toBe(false);
    });

    it('should return false for empty alien array', () => {
      expect(alienReachBottom([], 510)).toBe(false);
    });
  });

  describe('boundary and edge cases', () => {
    it('should return false for zero-size rectangles', () => {
      const a = { x: 5, y: 5, width: 0, height: 0 };
      const b = { x: 5, y: 5, width: 0, height: 0 };
      expect(rectsOverlap(a, b)).toBe(false);
    });

    it('should return false when one rectangle has zero width', () => {
      const a = { x: 0, y: 0, width: 0, height: 10 };
      const b = { x: 0, y: 0, width: 10, height: 10 };
      expect(rectsOverlap(a, b)).toBe(false);
    });

    it('should return false when one rectangle has zero height', () => {
      const a = { x: 0, y: 0, width: 10, height: 0 };
      const b = { x: 0, y: 0, width: 10, height: 10 };
      expect(rectsOverlap(a, b)).toBe(false);
    });

    it('should handle negative coordinates', () => {
      const a = { x: -20, y: -20, width: 10, height: 10 };
      const b = { x: -15, y: -15, width: 10, height: 10 };
      expect(rectsOverlap(a, b)).toBe(true);
    });

    it('should handle negative coordinates with no overlap', () => {
      const a = { x: -50, y: -50, width: 10, height: 10 };
      const b = { x: -10, y: -10, width: 10, height: 10 };
      expect(rectsOverlap(a, b)).toBe(false);
    });

    it('should handle very large coordinates', () => {
      const a = { x: 1e9, y: 1e9, width: 10, height: 10 };
      const b = { x: 1e9 + 5, y: 1e9 + 5, width: 10, height: 10 };
      expect(rectsOverlap(a, b)).toBe(true);
    });

    it('should handle zero-size bullet vs shield', () => {
      const shield = {
        x: 50,
        y: 400,
        blocks: [[1, 1, 1]],
      };
      const bullet = { x: 55, y: 405, width: 0, height: 0 };
      const hits = bulletHitsShield(bullet, shield, 4);
      expect(hits).toEqual([]);
    });

    it('should handle shield with empty blocks array', () => {
      const shield = {
        x: 50,
        y: 400,
        blocks: [],
      };
      const bullet = { x: 55, y: 405, width: 3, height: 10 };
      const hits = bulletHitsShield(bullet, shield, 4);
      expect(hits).toEqual([]);
    });
  });

  describe('invalid / null input handling', () => {
    it('bulletHitsAlien should return false for null alien', () => {
      const bullet = { x: 50, y: 50, width: 3, height: 10 };
      expect(bulletHitsAlien(bullet, null)).toBe(false);
    });

    it('bulletHitsAlien should return false for undefined alien', () => {
      const bullet = { x: 50, y: 50, width: 3, height: 10 };
      expect(bulletHitsAlien(bullet, undefined)).toBe(false);
    });

    it('bulletHitsPlayer should return false for null player', () => {
      const bullet = { x: 50, y: 50, width: 3, height: 10 };
      expect(bulletHitsPlayer(bullet, null)).toBe(false);
    });

    it('bulletHitsPlayer should return false for null bullet', () => {
      const player = { x: 50, y: 50, width: 36, height: 24 };
      expect(bulletHitsPlayer(null, player)).toBe(false);
    });

    it('bulletHitsShield should return empty array for null bullet', () => {
      const shield = { x: 50, y: 400, blocks: [[1, 1]] };
      expect(bulletHitsShield(null, shield, 4)).toEqual([]);
    });

    it('bulletHitsShield should return empty array for null shield', () => {
      const bullet = { x: 55, y: 405, width: 3, height: 10 };
      expect(bulletHitsShield(bullet, null, 4)).toEqual([]);
    });

    it('alienHitsPlayer should return false for null alien', () => {
      const player = { x: 200, y: 510, width: 36, height: 24 };
      expect(alienHitsPlayer(null, player)).toBe(false);
    });

    it('alienReachBottom should return false for null input', () => {
      expect(alienReachBottom(null, 510)).toBe(false);
    });
  });
});

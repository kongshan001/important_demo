/**
 * @fileoverview Tests for shield management module.
 */

import { describe, it, expect } from 'vitest';
import {
  createShield,
  createShields,
  damageShield,
  isShieldEmpty,
  resetShields,
  getShieldBlockCount,
} from '../src/core/shield.js';
import { SHIELD_COUNT, SHIELD_BLOCK_SIZE, SHIELD_PATTERN } from '../src/config.js';

describe('shield', () => {
  describe('createShield', () => {
    it('should create a shield with correct dimensions', () => {
      const shield = createShield(100, 400);
      expect(shield.x).toBe(100);
      expect(shield.y).toBe(400);
      expect(shield.blocks.length).toBe(SHIELD_PATTERN.length);
      expect(shield.blocks[0].length).toBe(SHIELD_PATTERN[0].length);
    });

    it('should have blocks matching the pattern', () => {
      const shield = createShield(0, 0);
      let totalBlocks = 0;
      for (const row of shield.blocks) {
        for (const cell of row) {
          if (cell === 1) totalBlocks++;
        }
      }
      let expectedBlocks = 0;
      for (const row of SHIELD_PATTERN) {
        for (const cell of row) {
          if (cell === 1) expectedBlocks++;
        }
      }
      expect(totalBlocks).toBe(expectedBlocks);
    });
  });

  describe('createShields', () => {
    it('should create the correct number of shields', () => {
      const shields = createShields();
      expect(shields.length).toBe(SHIELD_COUNT);
    });

    it('should create shields at different horizontal positions', () => {
      const shields = createShields();
      const positions = shields.map((s) => s.x);
      for (let i = 1; i < positions.length; i++) {
        expect(positions[i]).toBeGreaterThan(positions[i - 1]);
      }
    });
  });

  describe('damageShield', () => {
    it('should remove blocks around hit point', () => {
      const shield = createShield(100, 400);
      const beforeCount = getShieldBlockCount(shield);
      // Hit near center of shield
      const hitX = shield.x + (SHIELD_PATTERN[0].length * SHIELD_BLOCK_SIZE) / 2;
      const hitY = shield.y + (SHIELD_PATTERN.length * SHIELD_BLOCK_SIZE) / 2;
      const damaged = damageShield(shield, hitX, hitY);
      const afterCount = getShieldBlockCount(damaged);
      expect(afterCount).toBeLessThan(beforeCount);
    });

    it('should not modify the original shield', () => {
      const shield = createShield(100, 400);
      const originalCount = getShieldBlockCount(shield);
      damageShield(shield, 110, 410);
      expect(getShieldBlockCount(shield)).toBe(originalCount);
    });

    it('should handle hits outside shield gracefully', () => {
      const shield = createShield(100, 400);
      const beforeCount = getShieldBlockCount(shield);
      const damaged = damageShield(shield, 0, 0);
      // No blocks at (0,0) relative to shield, but some blocks may be damaged
      // The point is it should not throw
      expect(typeof getShieldBlockCount(damaged)).toBe('number');
    });
  });

  describe('isShieldEmpty', () => {
    it('should return false for a new shield', () => {
      const shield = createShield(100, 400);
      expect(isShieldEmpty(shield)).toBe(false);
    });

    it('should return true when all blocks are removed', () => {
      const shield = createShield(100, 400);
      const emptyShield = { ...shield, blocks: shield.blocks.map((row) => row.map(() => 0)) };
      expect(isShieldEmpty(emptyShield)).toBe(true);
    });
  });

  describe('resetShields', () => {
    it('should create fresh shields', () => {
      const shields1 = createShields();
      const shields2 = resetShields();
      expect(shields2.length).toBe(shields1.length);
      // Each should have full block counts
      for (const shield of shields2) {
        const count = getShieldBlockCount(shield);
        expect(count).toBeGreaterThan(0);
      }
    });
  });

  describe('getShieldBlockCount', () => {
    it('should return positive count for new shield', () => {
      const shield = createShield(0, 0);
      expect(getShieldBlockCount(shield)).toBeGreaterThan(0);
    });

    it('should return 0 for empty shield', () => {
      const shield = createShield(0, 0);
      const emptyShield = { ...shield, blocks: shield.blocks.map((row) => row.map(() => 0)) };
      expect(getShieldBlockCount(emptyShield)).toBe(0);
    });
  });
});

/**
 * @fileoverview Tests for alien formation management module.
 */

import { describe, it, expect } from 'vitest';
import {
  getAlienTypeForRow,
  createFormation,
  getAliveAliens,
  countAliveAliens,
  getFormationSpeed,
  moveFormation,
  dropFormation,
  removeAlien,
  getBottomRowAliens,
  getAlienScreenPosition,
} from '../src/core/formation.js';
import { ALIEN_ROWS, ALIEN_COLS, ALIEN_MOVE_INTERVAL, CANVAS_WIDTH } from '../src/config.js';

describe('formation', () => {
  describe('getAlienTypeForRow', () => {
    it('should return small alien type for row 0', () => {
      const type = getAlienTypeForRow(0);
      expect(type.score).toBe(30);
    });

    it('should return medium alien type for rows 1-2', () => {
      expect(getAlienTypeForRow(1).score).toBe(20);
      expect(getAlienTypeForRow(2).score).toBe(20);
    });

    it('should return large alien type for rows 3-4', () => {
      expect(getAlienTypeForRow(3).score).toBe(10);
      expect(getAlienTypeForRow(4).score).toBe(10);
    });
  });

  describe('createFormation', () => {
    it('should create correct number of aliens', () => {
      const f = createFormation(1);
      expect(f.aliens.length).toBe(ALIEN_ROWS * ALIEN_COLS);
    });

    it('should have all aliens alive initially', () => {
      const f = createFormation(1);
      expect(f.aliens.every((a) => a.alive)).toBe(true);
    });

    it('should start moving right (direction = 1)', () => {
      const f = createFormation(1);
      expect(f.direction).toBe(1);
    });

    it('should have animFrame starting at 0', () => {
      const f = createFormation(1);
      expect(f.animFrame).toBe(0);
    });

    it('should increase offsetY for higher levels', () => {
      const f1 = createFormation(1);
      const f3 = createFormation(3);
      expect(f3.offsetY).toBeGreaterThan(f1.offsetY);
    });
  });

  describe('getAliveAliens', () => {
    it('should return all aliens when none destroyed', () => {
      const f = createFormation(1);
      const alive = getAliveAliens(f);
      expect(alive.length).toBe(ALIEN_ROWS * ALIEN_COLS);
    });

    it('should exclude destroyed aliens', () => {
      const f = removeAlien(createFormation(1), 0);
      expect(getAliveAliens(f).length).toBe(ALIEN_ROWS * ALIEN_COLS - 1);
    });
  });

  describe('countAliveAliens', () => {
    it('should count all alive aliens', () => {
      const f = createFormation(1);
      expect(countAliveAliens(f)).toBe(ALIEN_ROWS * ALIEN_COLS);
    });
  });

  describe('removeAlien', () => {
    it('should mark the specified alien as dead', () => {
      const f = createFormation(1);
      const newF = removeAlien(f, 0);
      expect(newF.aliens[0].alive).toBe(false);
      expect(countAliveAliens(newF)).toBe(ALIEN_ROWS * ALIEN_COLS - 1);
    });

    it('should not modify other aliens', () => {
      const f = createFormation(1);
      const newF = removeAlien(f, 5);
      expect(newF.aliens[4].alive).toBe(true);
      expect(newF.aliens[5].alive).toBe(false);
      expect(newF.aliens[6].alive).toBe(true);
    });
  });

  describe('getFormationSpeed', () => {
    it('should return base interval for full formation', () => {
      const f = createFormation(1);
      const speed = getFormationSpeed(f, ALIEN_MOVE_INTERVAL);
      expect(speed).toBe(ALIEN_MOVE_INTERVAL); // full formation, first entry in table
    });

    it('should be faster with fewer aliens', () => {
      const f = createFormation(1);
      // Remove most aliens
      let reduced = f;
      for (let i = 0; i < 50; i++) {
        reduced = removeAlien(reduced, i);
      }
      const speedFull = getFormationSpeed(f, ALIEN_MOVE_INTERVAL);
      const speedReduced = getFormationSpeed(reduced, ALIEN_MOVE_INTERVAL);
      expect(speedReduced).toBeLessThan(speedFull);
    });
  });

  describe('moveFormation', () => {
    it('should move formation in current direction', () => {
      const f = createFormation(1);
      // Use a small offset so formation stays within canvas bounds
      const result = moveFormation(f, 0);
      expect(result.newOffsetX).toBe(0 + 8); // FORMATION_STEP_X = 8
      expect(result.shouldDrop).toBe(false);
    });

    it('should toggle animFrame on move', () => {
      const f = createFormation(1);
      const result = moveFormation(f, 0);
      expect(result.newFormation.animFrame).toBe(1);
    });

    it('should detect boundary collision and request drop', () => {
      const f = createFormation(1);
      // Move formation far right to hit boundary
      const farRight = CANVAS_WIDTH + 100;
      const result = moveFormation(f, farRight);
      expect(result.shouldDrop).toBe(true);
      expect(result.newFormation.direction).toBe(-1);
    });
  });

  describe('dropFormation', () => {
    it('should increase offsetY by ALIEN_DROP_DISTANCE', () => {
      const f = createFormation(1);
      const dropped = dropFormation(f);
      expect(dropped.offsetY).toBe(f.offsetY + 16); // ALIEN_DROP_DISTANCE = 16
    });
  });

  describe('getBottomRowAliens', () => {
    it('should return one alien per column (bottom-most alive)', () => {
      const f = createFormation(1);
      const bottom = getBottomRowAliens(f);
      expect(bottom.length).toBe(ALIEN_COLS);
      // All should be from the last row
      for (const { alien } of bottom) {
        expect(alien.row).toBe(ALIEN_ROWS - 1);
      }
    });

    it('should return second-to-last row when bottom row is destroyed', () => {
      const f = createFormation(1);
      // Destroy all bottom row aliens
      let reduced = f;
      for (let i = f.aliens.length - ALIEN_COLS; i < f.aliens.length; i++) {
        reduced = removeAlien(reduced, i);
      }
      const bottom = getBottomRowAliens(reduced);
      expect(bottom.length).toBe(ALIEN_COLS);
      for (const { alien } of bottom) {
        expect(alien.row).toBe(ALIEN_ROWS - 2);
      }
    });
  });

  describe('getAlienScreenPosition', () => {
    it('should return valid screen coordinates', () => {
      const f = createFormation(1);
      const alien = f.aliens[0];
      const pos = getAlienScreenPosition(alien, 50, 60);
      expect(pos.x).toBeGreaterThanOrEqual(0);
      expect(pos.y).toBeGreaterThanOrEqual(0);
    });
  });
});

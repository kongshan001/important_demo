/**
 * @fileoverview Unit tests for the particle effects system.
 */

import { describe, it, expect } from 'vitest';
import {
  createParticle,
  createWinParticles,
  createDrawParticles,
  updateParticle,
  updateParticles,
  removeDeadParticles,
  hasActiveParticles,
} from '../src/core/particle.js';
import {
  PARTICLE_COUNT_WIN,
  PARTICLE_COUNT_DRAW,
  PARTICLE_GRAVITY,
  PARTICLE_COLORS_WIN,
  PARTICLE_COLORS_DRAW,
} from '../src/config.js';

describe('particle', () => {
  describe('createParticle', () => {
    it('should create a particle with correct properties', () => {
      const p = createParticle(100, 200, '#ff0000');
      expect(p.x).toBe(100);
      expect(p.y).toBe(200);
      expect(p.color).toBe('#ff0000');
      expect(p.alpha).toBe(1);
      expect(p.active).toBe(true);
      expect(p.life).toBe(0);
    });

    it('should have velocity in a random direction', () => {
      const p = createParticle(0, 0, '#000');
      expect(typeof p.vx).toBe('number');
      expect(typeof p.vy).toBe('number');
    });

    it('should accept a custom lifetime', () => {
      const p = createParticle(0, 0, '#000', 500);
      expect(p.maxLife).toBe(500);
    });

    it('should use default lifetime when not specified', () => {
      const p = createParticle(0, 0, '#000');
      expect(p.maxLife).toBeGreaterThan(0);
    });
  });

  describe('createWinParticles', () => {
    it('should create the correct number of particles', () => {
      const particles = createWinParticles(240, 240);
      expect(particles).toHaveLength(PARTICLE_COUNT_WIN);
    });

    it('should use win colors', () => {
      const particles = createWinParticles(240, 240);
      for (const p of particles) {
        expect(PARTICLE_COLORS_WIN).toContain(p.color);
      }
    });
  });

  describe('createDrawParticles', () => {
    it('should create the correct number of particles', () => {
      const particles = createDrawParticles(240, 240);
      expect(particles).toHaveLength(PARTICLE_COUNT_DRAW);
    });

    it('should use draw colors', () => {
      const particles = createDrawParticles(240, 240);
      for (const p of particles) {
        expect(PARTICLE_COLORS_DRAW).toContain(p.color);
      }
    });
  });

  describe('updateParticle', () => {
    it('should update position based on velocity', () => {
      const p = createParticle(100, 100, '#000');
      const originalVx = p.vx;
      const updated = updateParticle(p, 16);
      expect(updated.x).toBeCloseTo(100 + originalVx, 1);
    });

    it('should apply gravity to vy', () => {
      const p = createParticle(100, 100, '#000');
      const updated = updateParticle(p, 16);
      expect(updated.vy).toBeCloseTo(p.vy + PARTICLE_GRAVITY, 3);
    });

    it('should increase life', () => {
      const p = createParticle(100, 100, '#000');
      const updated = updateParticle(p, 32);
      expect(updated.life).toBe(32);
    });

    it('should decrease alpha over time', () => {
      const p = { ...createParticle(100, 100, '#000'), maxLife: 100 };
      const updated = updateParticle(p, 50);
      expect(updated.alpha).toBeLessThan(1);
    });

    it('should deactivate when life exceeds maxLife', () => {
      const p = { ...createParticle(100, 100, '#000'), maxLife: 100, life: 99 };
      const updated = updateParticle(p, 16);
      expect(updated.active).toBe(false);
    });

    it('should not update inactive particles', () => {
      const p = { ...createParticle(100, 100, '#000'), active: false };
      const updated = updateParticle(p, 16);
      expect(updated).toBe(p);
    });
  });

  describe('updateParticles', () => {
    it('should update all particles', () => {
      const particles = [
        createParticle(0, 0, '#000'),
        createParticle(100, 100, '#000'),
      ];
      const updated = updateParticles(particles, 16);
      expect(updated).toHaveLength(2);
      expect(updated[0].life).toBe(16);
      expect(updated[1].life).toBe(16);
    });
  });

  describe('removeDeadParticles', () => {
    it('should remove inactive particles', () => {
      const particles = [
        { active: true },
        { active: false },
        { active: true },
      ];
      const filtered = removeDeadParticles(particles);
      expect(filtered).toHaveLength(2);
    });

    it('should return empty array if all inactive', () => {
      const particles = [
        { active: false },
        { active: false },
      ];
      expect(removeDeadParticles(particles)).toHaveLength(0);
    });
  });

  describe('hasActiveParticles', () => {
    it('should return true when at least one active', () => {
      expect(hasActiveParticles([{ active: true }, { active: false }])).toBe(true);
    });

    it('should return false when all inactive', () => {
      expect(hasActiveParticles([{ active: false }, { active: false }])).toBe(false);
    });

    it('should return false for empty array', () => {
      expect(hasActiveParticles([])).toBe(false);
    });
  });
});

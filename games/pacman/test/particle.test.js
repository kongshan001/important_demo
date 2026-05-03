/**
 * @fileoverview Tests for particle effect system.
 */

import { describe, it, expect } from 'vitest';
import {
  createParticleSystem,
  createParticle,
  createScoreFloat,
} from '../src/core/particle.js';
import { PARTICLE } from '../src/config.js';

describe('particle', () => {
  describe('createParticle', () => {
    it('should create a particle with correct properties', () => {
      const p = createParticle(10, 20, 5, -3, 3, '#ff0000', 1000);
      expect(p.x).toBe(10);
      expect(p.y).toBe(20);
      expect(p.vx).toBe(5);
      expect(p.vy).toBe(-3);
      expect(p.size).toBe(3);
      expect(p.color).toBe('#ff0000');
      expect(p.lifetime).toBe(1000);
      expect(p.age).toBe(0);
      expect(p.alive).toBe(true);
    });
  });

  describe('createScoreFloat', () => {
    it('should create a score float particle', () => {
      const sf = createScoreFloat(50, 60, 200, '#f1c40f', 1500);
      expect(sf.x).toBe(50);
      expect(sf.y).toBe(60);
      expect(sf.score).toBe(200);
      expect(sf.color).toBe('#f1c40f');
      expect(sf.lifetime).toBe(1500);
      expect(sf.type).toBe('scoreFloat');
      expect(sf.alive).toBe(true);
    });
  });

  describe('createParticleSystem', () => {
    it('should start with no particles', () => {
      const ps = createParticleSystem();
      expect(ps.getParticles()).toEqual([]);
    });

    it('should add eat-dot particles', () => {
      const ps = createParticleSystem();
      ps.addEatDotEffect(100, 100);
      expect(ps.getParticles().length).toBe(PARTICLE.EAT_DOT_COUNT);
    });

    it('should add eat-ghost particles', () => {
      const ps = createParticleSystem();
      ps.addEatGhostEffect(100, 100);
      expect(ps.getParticles().length).toBe(PARTICLE.EAT_GHOST_COUNT);
    });

    it('should add death particles', () => {
      const ps = createParticleSystem();
      ps.addDeathEffect(100, 100);
      expect(ps.getParticles().length).toBe(PARTICLE.DEATH_COUNT);
    });

    it('should add score float', () => {
      const ps = createParticleSystem();
      ps.addScoreFloat(100, 100, 200);
      expect(ps.getParticles().length).toBe(1);
      expect(ps.getParticles()[0].type).toBe('scoreFloat');
    });

    it('should update particle positions', () => {
      const ps = createParticleSystem();
      ps.addEatDotEffect(100, 100);
      const before = ps.getParticles()[0];
      const beforeX = before.x;
      ps.update(16);
      const after = ps.getParticles()[0];
      // Particles should have moved
      expect(after.x).not.toBe(beforeX);
    });

    it('should age particles and remove dead ones', () => {
      const ps = createParticleSystem();
      ps.addEatDotEffect(100, 100);
      ps.update(PARTICLE.LIFETIME + 1);
      expect(ps.getParticles().length).toBe(0);
    });

    it('should clear all particles', () => {
      const ps = createParticleSystem();
      ps.addEatDotEffect(100, 100);
      ps.addDeathEffect(100, 100);
      ps.clear();
      expect(ps.getParticles()).toEqual([]);
    });

    it('should enforce max particles limit', () => {
      const ps = createParticleSystem();
      // Add lots of particles
      for (let i = 0; i < 50; i++) {
        ps.addEatGhostEffect(100, 100);
      }
      // Should not exceed MAX_PARTICLES after update
      ps.update(1);
      expect(ps.getParticles().length).toBeLessThanOrEqual(PARTICLE.MAX_PARTICLES);
    });
  });
});

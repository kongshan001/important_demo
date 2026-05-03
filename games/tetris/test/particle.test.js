/**
 * @fileoverview Unit tests for the particle system.
 */

import { describe, it, expect } from 'vitest';
import { createParticle, createParticleSystem } from '../src/core/particle.js';
import { PARTICLE_CONFIG } from '../src/config.js';

describe('createParticle', () => {
  it('should create a particle with position and color', () => {
    const p = createParticle(100, 200, '#ff0000');
    expect(p.x).toBe(100);
    expect(p.y).toBe(200);
    expect(p.color).toBe('#ff0000');
  });

  it('should default to white color', () => {
    const p = createParticle(0, 0);
    expect(p.color).toBe('#ffffff');
  });

  it('should have velocity', () => {
    const p = createParticle(0, 0);
    expect(typeof p.vx).toBe('number');
    expect(typeof p.vy).toBe('number');
  });

  it('should have size within configured range', () => {
    // Create many particles to check range
    for (let i = 0; i < 100; i++) {
      const p = createParticle(0, 0);
      expect(p.size).toBeGreaterThanOrEqual(PARTICLE_CONFIG.MIN_SIZE);
      expect(p.size).toBeLessThanOrEqual(PARTICLE_CONFIG.MAX_SIZE);
    }
  });

  it('should be alive when created', () => {
    const p = createParticle(0, 0);
    expect(p.isAlive()).toBe(true);
  });

  it('should die after lifetime expires', () => {
    const p = createParticle(0, 0);
    p.update(PARTICLE_CONFIG.LIFETIME + 1);
    expect(p.isAlive()).toBe(false);
  });

  it('should update position based on velocity', () => {
    const p = createParticle(0, 0);
    const originalX = p.x;
    const originalY = p.y;
    p.update(0.1);
    // Position should have changed
    expect(p.x).not.toBe(originalX);
  });

  it('should apply gravity to vy', () => {
    const p = createParticle(0, 0);
    const originalVY = p.vy;
    p.update(0.1);
    expect(p.vy).toBeGreaterThan(originalVY);
  });

  it('getOpacity should return 1 when alive', () => {
    const p = createParticle(0, 0);
    expect(p.getOpacity()).toBe(1);
  });

  it('getOpacity should decrease over time', () => {
    const p = createParticle(0, 0);
    p.update(PARTICLE_CONFIG.LIFETIME / 2);
    expect(p.getOpacity()).toBeLessThan(1);
    expect(p.getOpacity()).toBeGreaterThan(0);
  });

  it('getOpacity should be 0 when dead', () => {
    const p = createParticle(0, 0);
    p.update(PARTICLE_CONFIG.LIFETIME + 1);
    expect(p.getOpacity()).toBe(0);
  });
});

describe('createParticleSystem', () => {
  it('should start with no particles', () => {
    const ps = createParticleSystem();
    expect(ps.particles()).toEqual([]);
    ps.clear();
  });

  it('should emit particles', () => {
    const ps = createParticleSystem();
    ps.emit(100, 100, 5);
    expect(ps.particles()).toHaveLength(5);
    ps.clear();
  });

  it('should emit particles with custom color', () => {
    const ps = createParticleSystem();
    ps.emit(0, 0, 3, '#ff0000');
    const particles = ps.particles();
    expect(particles.every(p => p.color === '#ff0000')).toBe(true);
    ps.clear();
  });

  it('should create line-clear effect', () => {
    const ps = createParticleSystem();
    ps.lineClearEffect(0, 19, 10);
    // Should create width * PARTICLES_PER_CELL particles
    const expected = 10 * PARTICLE_CONFIG.PARTICLES_PER_CELL;
    expect(ps.particles()).toHaveLength(expected);
    ps.clear();
  });

  it('should create game-over effect', () => {
    const ps = createParticleSystem();
    ps.gameOverEffect();
    expect(ps.particles()).toHaveLength(PARTICLE_CONFIG.GAME_OVER_COUNT);
    ps.clear();
  });

  it('should update particles', () => {
    const ps = createParticleSystem();
    ps.emit(0, 0, 5);
    const originalY = ps.particles()[0].y;
    ps.update(0.1);
    // After update, particles should have moved
    const newParticles = ps.particles();
    // They should still be alive
    expect(newParticles.length).toBe(5);
  });

  it('should remove dead particles', () => {
    const ps = createParticleSystem();
    ps.emit(0, 0, 5);
    ps.update(PARTICLE_CONFIG.LIFETIME + 1);
    expect(ps.particles()).toHaveLength(0);
    ps.clear();
  });

  it('clear should remove all particles', () => {
    const ps = createParticleSystem();
    ps.emit(0, 0, 20);
    expect(ps.particles()).toHaveLength(20);
    ps.clear();
    expect(ps.particles()).toHaveLength(0);
  });
});

/**
 * particle.test.js - Tests for Particle and ParticleSystem
 */

import { describe, it, expect } from 'vitest';
import { Particle, createExplosion, ParticleSystem } from '../src/core/particle.js';
import {
  PARTICLES_PER_BRICK,
  PARTICLE_LIFE_MIN,
  PARTICLE_LIFE_MAX,
  PARTICLE_MAX_TOTAL,
} from '../src/config.js';

describe('Particle', () => {
  it('stores properties', () => {
    const p = new Particle(10, 20, 1, -1, '#ff0000', 30);
    expect(p.x).toBe(10);
    expect(p.y).toBe(20);
    expect(p.vx).toBe(1);
    expect(p.vy).toBe(-1);
    expect(p.color).toBe('#ff0000');
    expect(p.life).toBe(30);
    expect(p.maxLife).toBe(30);
    expect(p.alive).toBe(true);
  });

  it('update() moves particle and decrements life', () => {
    const p = new Particle(10, 20, 2, 3, '#fff', 5);
    p.update();
    expect(p.x).toBe(12);
    expect(p.y).toBe(23); // 20 + 3 + 0.05 gravity
    expect(p.life).toBe(4);
    expect(p.alive).toBe(true);
  });

  it('dies when life reaches 0', () => {
    const p = new Particle(10, 20, 0, 0, '#fff', 1);
    p.update();
    expect(p.life).toBe(0);
    expect(p.alive).toBe(false);
  });

  it('opacity decreases with life', () => {
    const p = new Particle(0, 0, 0, 0, '#fff', 10);
    expect(p.opacity).toBeCloseTo(1);
    p.update(); // life = 9
    expect(p.opacity).toBeCloseTo(0.9);
  });

  it('opacity is 0 when dead', () => {
    const p = new Particle(0, 0, 0, 0, '#fff', 1);
    p.update();
    expect(p.opacity).toBe(0);
  });

  it('applies small gravity', () => {
    const p = new Particle(0, 0, 0, 0, '#fff', 100);
    const vyBefore = p.vy;
    p.update();
    expect(p.vy).toBeCloseTo(vyBefore + 0.05);
  });
});

describe('createExplosion', () => {
  it('creates the requested number of particles', () => {
    const particles = createExplosion(50, 50, '#ff0000', 10);
    expect(particles).toHaveLength(10);
  });

  it('uses default count when not specified', () => {
    const particles = createExplosion(50, 50, '#ff0000');
    expect(particles).toHaveLength(PARTICLES_PER_BRICK);
  });

  it('all particles are at the center initially', () => {
    const particles = createExplosion(100, 200, '#fff', 5);
    for (const p of particles) {
      expect(p.x).toBe(100);
      expect(p.y).toBe(200);
    }
  });

  it('particles have random velocities', () => {
    const particles = createExplosion(50, 50, '#fff', 20);
    const vxValues = particles.map((p) => p.vx);
    const allSame = vxValues.every((v) => v === vxValues[0]);
    // With 20 particles, extremely unlikely all have the same vx
    expect(allSame).toBe(false);
  });

  it('particles have life within valid range', () => {
    const particles = createExplosion(50, 50, '#fff', 50);
    for (const p of particles) {
      expect(p.life).toBeGreaterThanOrEqual(PARTICLE_LIFE_MIN);
      expect(p.life).toBeLessThanOrEqual(PARTICLE_LIFE_MAX);
    }
  });

  it('particles inherit the given color', () => {
    const particles = createExplosion(50, 50, '#ffcc40', 5);
    for (const p of particles) {
      expect(p.color).toBe('#ffcc40');
    }
  });
});

describe('ParticleSystem', () => {
  it('starts empty', () => {
    const ps = new ParticleSystem();
    expect(ps.count).toBe(0);
    expect(ps.particles).toHaveLength(0);
  });

  it('emit() adds particles', () => {
    const ps = new ParticleSystem();
    const particles = createExplosion(50, 50, '#fff', 5);
    ps.emit(particles);
    expect(ps.count).toBe(5);
  });

  it('emit() respects max total cap', () => {
    const ps = new ParticleSystem();
    // Fill to near capacity
    const bigBatch = createExplosion(50, 50, '#fff', PARTICLE_MAX_TOTAL - 2);
    ps.emit(bigBatch);
    expect(ps.count).toBe(PARTICLE_MAX_TOTAL - 2);

    // Try adding more than remaining space
    const overflow = createExplosion(50, 50, '#fff', 10);
    ps.emit(overflow);
    expect(ps.count).toBe(PARTICLE_MAX_TOTAL); // capped
  });

  it('update() removes dead particles', () => {
    const ps = new ParticleSystem();
    const p1 = new Particle(0, 0, 0, 0, '#fff', 1);
    const p2 = new Particle(0, 0, 0, 0, '#fff', 10);
    ps.emit([p1, p2]);
    expect(ps.count).toBe(2);

    ps.update(); // p1 dies, p2 alive
    expect(ps.count).toBe(1);
  });

  it('clear() removes all particles', () => {
    const ps = new ParticleSystem();
    ps.emit(createExplosion(50, 50, '#fff', 10));
    ps.clear();
    expect(ps.count).toBe(0);
  });

  it('handles multiple update cycles', () => {
    const ps = new ParticleSystem();
    const p = new Particle(0, 0, 0, 0, '#fff', 3);
    ps.emit([p]);

    ps.update(); // life 2
    expect(ps.count).toBe(1);
    ps.update(); // life 1
    expect(ps.count).toBe(1);
    ps.update(); // life 0 -> dead
    expect(ps.count).toBe(0);
  });
});

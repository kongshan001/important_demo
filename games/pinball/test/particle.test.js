/**
 * @fileoverview Unit tests for particle system.
 */

import { describe, it, expect } from 'vitest';
import { createParticleSystem } from '../src/core/particle.js';

describe('createParticleSystem', () => {
  it('creates a particle system with no particles', () => {
    const ps = createParticleSystem();
    expect(ps.getCount()).toBe(0);
    expect(ps.getParticles()).toEqual([]);
  });

  it('emits spark particles', () => {
    const ps = createParticleSystem();
    ps.emitSparks(100, 200);
    expect(ps.getCount()).toBe(8); // PARTICLE_SPARK_COUNT default
    const particles = ps.getParticles();
    expect(particles[0].type).toBe('spark');
    expect(particles[0].x).toBe(100);
    expect(particles[0].y).toBe(200);
  });

  it('emits spark particles with custom count', () => {
    const ps = createParticleSystem();
    ps.emitSparks(100, 200, 5);
    expect(ps.getCount()).toBe(5);
  });

  it('emits flipper sparks', () => {
    const ps = createParticleSystem();
    ps.emitFlipperSparks(150, 600);
    expect(ps.getCount()).toBe(4); // PARTICLE_FLIPPER_SPARK_COUNT
  });

  it('emits score float particles', () => {
    const ps = createParticleSystem();
    ps.emitScoreFloat(100, 200, 500);
    expect(ps.getCount()).toBe(1);
    const particles = ps.getParticles();
    expect(particles[0].type).toBe('float');
    expect(particles[0].text).toBe('500');
  });

  it('emits combo float particles', () => {
    const ps = createParticleSystem();
    ps.emitComboFloat(100, 200, 3);
    expect(ps.getCount()).toBe(1);
    const particles = ps.getParticles();
    expect(particles[0].type).toBe('combo');
    expect(particles[0].text).toBe('x3');
  });

  it('updates particles and removes dead ones', () => {
    const ps = createParticleSystem({ maxCount: 200 });
    ps.emitSparks(100, 200);
    expect(ps.getCount()).toBe(8);

    // Update past particle lifetime
    ps.update(1); // PARTICLE_SPARK_LIFE is 0.5
    expect(ps.getCount()).toBe(0);
  });

  it('particles move over time', () => {
    const ps = createParticleSystem();
    ps.emitSparks(100, 200);
    const p1 = ps.getParticles()[0];
    const initialX = p1.x;
    const initialY = p1.y;

    ps.update(0.1);
    const p2 = ps.getParticles()[0];
    // Particle should have moved
    expect(p2.x).not.toBe(initialX);
    expect(p2.y).not.toBe(initialY);
  });

  it('respects max count and recycles oldest', () => {
    const ps = createParticleSystem({ maxCount: 10 });
    // Emit more than max
    ps.emitSparks(100, 200, 10);
    expect(ps.getCount()).toBe(10);
    ps.emitSparks(100, 200, 5);
    // Should still have at most maxCount particles
    expect(ps.getCount()).toBeLessThanOrEqual(10);
  });

  it('clears all particles', () => {
    const ps = createParticleSystem();
    ps.emitSparks(100, 200);
    ps.clear();
    expect(ps.getCount()).toBe(0);
  });

  it('resets particle system', () => {
    const ps = createParticleSystem();
    ps.emitSparks(100, 200);
    ps.reset();
    expect(ps.getCount()).toBe(0);
    expect(ps.getParticles()).toEqual([]);
  });
});

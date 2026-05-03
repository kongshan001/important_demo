/**
 * Unit tests for Particle and ParticleSystem.
 */
import { describe, it, expect } from 'vitest';
import { Particle, ParticleSystem } from '../src/core/particle.js';

describe('Particle', () => {
  it('should initialize with correct state', () => {
    const p = new Particle(100, 200, 10, -20, '#FFD700', 1.0);
    expect(p.x).toBe(100);
    expect(p.y).toBe(200);
    expect(p.vx).toBe(10);
    expect(p.vy).toBe(-20);
    expect(p.color).toBe('#FFD700');
    expect(p.lifetime).toBe(1.0);
    expect(p.alive).toBe(true);
  });

  it('should move based on velocity each update', () => {
    const p = new Particle(0, 0, 100, 200, '#FFD700', 2.0);
    p.update(0.1);
    expect(p.x).toBeCloseTo(10, 1);
    expect(p.y).toBeCloseTo(20, 1);
  });

  it('should reduce lifetime on each update', () => {
    const p = new Particle(0, 0, 0, 0, '#FFD700', 1.0);
    p.update(0.3);
    expect(p.lifetime).toBeCloseTo(0.7, 1);
  });

  it('should die when lifetime reaches zero', () => {
    const p = new Particle(0, 0, 0, 0, '#FFD700', 0.5);
    p.update(0.5);
    expect(p.lifetime).toBeLessThanOrEqual(0);
    expect(p.alive).toBe(false);
  });

  it('should die when lifetime goes below zero', () => {
    const p = new Particle(0, 0, 0, 0, '#FFD700', 0.3);
    p.update(1.0);
    expect(p.alive).toBe(false);
  });

  it('should calculate opacity based on remaining lifetime', () => {
    const p = new Particle(0, 0, 0, 0, '#FFD700', 1.0);
    expect(p.getOpacity()).toBe(1);
    p.update(0.5);
    expect(p.getOpacity()).toBeCloseTo(0.5, 1);
  });

  it('should return zero opacity when dead', () => {
    const p = new Particle(0, 0, 0, 0, '#FFD700', 0.1);
    p.update(1.0);
    expect(p.getOpacity()).toBe(0);
  });
});

describe('ParticleSystem', () => {
  it('should start with no particles', () => {
    const ps = new ParticleSystem();
    expect(ps.particles.length).toBe(0);
  });

  it('should spawn particles', () => {
    const ps = new ParticleSystem();
    ps.spawn(100, 200, 5, ['#FFD700'], {});
    expect(ps.particles.length).toBe(5);
  });

  it('should update all particles and remove dead ones', () => {
    const ps = new ParticleSystem();
    ps.spawn(0, 0, 3, ['#FFD700'], {
      minLifetime: 0.01,
      maxLifetime: 0.01
    });
    expect(ps.particles.length).toBe(3);
    // Update enough to kill all particles
    ps.update(1.0);
    expect(ps.particles.length).toBe(0);
  });

  it('should clear all particles', () => {
    const ps = new ParticleSystem();
    ps.spawn(100, 200, 10, ['#FFD700'], {});
    ps.clear();
    expect(ps.particles.length).toBe(0);
  });

  it('should spawn death explosion particles', () => {
    const ps = new ParticleSystem();
    ps.deathExplosion(100, 200);
    expect(ps.particles.length).toBeGreaterThan(0);
    expect(ps.particles.length).toBeLessThanOrEqual(25);
  });

  it('should spawn score celebration particles', () => {
    const ps = new ParticleSystem();
    ps.scoreCelebration(200, 300);
    expect(ps.particles.length).toBeGreaterThan(0);
    expect(ps.particles.length).toBeLessThanOrEqual(10);
  });

  it('should respect max particle count', () => {
    const ps = new ParticleSystem();
    // Spawn multiple batches
    ps.spawn(0, 0, 30, ['#FFD700'], {});
    ps.spawn(0, 0, 30, ['#FFD700'], {});
    // Total should be capped at PARTICLE_MAX_COUNT (50)
    expect(ps.particles.length).toBeLessThanOrEqual(50);
  });
});

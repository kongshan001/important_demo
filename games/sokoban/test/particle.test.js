/**
 * @fileoverview Tests for the particle system.
 */
import { describe, it, expect } from 'vitest';
import { createParticle, createParticleSystem } from '../src/core/particle.js';

describe('createParticle', () => {
  it('should create a particle with required properties', () => {
    const p = createParticle(100, 200);

    expect(p.x).toBe(100);
    expect(p.y).toBe(200);
    expect(p).toHaveProperty('vx');
    expect(p).toHaveProperty('vy');
    expect(p).toHaveProperty('life');
    expect(p).toHaveProperty('maxLife');
    expect(p).toHaveProperty('size');
    expect(p).toHaveProperty('color');
    expect(p).toHaveProperty('alpha');
    expect(p.alpha).toBe(1);
    expect(p.life).toBeGreaterThan(0);
    expect(p.size).toBeGreaterThan(0);
  });

  it('should use the provided color', () => {
    const p = createParticle(0, 0, '#ff0000');
    expect(p.color).toBe('#ff0000');
  });

  it('should apply overrides', () => {
    const p = createParticle(0, 0, '#fff', { vx: 50, vy: -100 });
    expect(p.vx).toBe(50);
    expect(p.vy).toBe(-100);
  });
});

describe('createParticleSystem', () => {
  it('should start with no particles', () => {
    const ps = createParticleSystem();
    expect(ps.getParticles()).toHaveLength(0);
  });

  it('should emit particles', () => {
    const ps = createParticleSystem();
    ps.emit(100, 100, 5);
    expect(ps.getParticles()).toHaveLength(5);
  });

  it('should emit particles with specified color', () => {
    const ps = createParticleSystem();
    ps.emit(100, 100, 3, '#2ecc71');
    const particles = ps.getParticles();
    for (const p of particles) {
      expect(p.color).toBe('#2ecc71');
    }
  });

  it('should update particles and remove dead ones', () => {
    const ps = createParticleSystem();
    ps.emit(100, 100, 3);

    // Update with a large dt to expire particles
    ps.update(99999);
    expect(ps.getParticles()).toHaveLength(0);
  });

  it('should reduce particle life on update', () => {
    const ps = createParticleSystem();
    ps.emit(100, 100, 1);
    const before = ps.getParticles()[0].life;

    ps.update(100);
    const after = ps.getParticles()[0].life;
    expect(after).toBeLessThan(before);
  });

  it('should update particle positions based on velocity', () => {
    const ps = createParticleSystem();
    ps.emit(100, 100, 1);
    const p = ps.getParticles()[0];
    const origX = p.x;
    const origY = p.y;

    ps.update(100); // 100ms -- short enough to not expire
    const updated = ps.getParticles()[0];
    if (updated) {
      expect(updated.x).not.toBe(origX);
      expect(updated.y).not.toBe(origY);
    }
  });

  it('should decrease alpha as life decreases', () => {
    const ps = createParticleSystem();
    ps.emit(100, 100, 1);
    const p = ps.getParticles()[0];

    // Update for half of particle lifetime
    ps.update(p.maxLife * 0.5);
    if (ps.getParticles().length > 0) {
      expect(ps.getParticles()[0].alpha).toBeLessThan(1);
    }
  });

  it('should emit boxOnTargetEffect particles', () => {
    const ps = createParticleSystem();
    ps.boxOnTargetEffect(200, 200);
    expect(ps.getParticles().length).toBeGreaterThan(0);
  });

  it('should emit levelCompleteEffect particles', () => {
    const ps = createParticleSystem();
    ps.levelCompleteEffect(800, 600);
    expect(ps.getParticles().length).toBeGreaterThan(0);
  });

  it('should clear all particles', () => {
    const ps = createParticleSystem();
    ps.emit(100, 100, 10);
    expect(ps.getParticles()).toHaveLength(10);
    ps.clear();
    expect(ps.getParticles()).toHaveLength(0);
  });

  it('should respect MAX_PARTICLES limit', () => {
    const ps = createParticleSystem();
    // Emit more than MAX (200)
    for (let i = 0; i < 25; i++) {
      ps.emit(100, 100, 10);
    }
    // Should not exceed 200
    expect(ps.getParticles().length).toBeLessThanOrEqual(200);
  });
});

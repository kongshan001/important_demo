/**
 * @fileoverview Tests for particle system.
 */

import { describe, it, expect } from 'vitest';
import { createParticleSystem } from '../src/core/particle.js';

describe('particle system', () => {
  it('should start with no particles', () => {
    const ps = createParticleSystem();
    expect(ps.getParticles().length).toBe(0);
  });

  it('should add alien explosion particles', () => {
    const ps = createParticleSystem();
    ps.addExplosion(100, 100);
    expect(ps.getParticles().length).toBeGreaterThan(0);
  });

  it('should add UFO explosion particles', () => {
    const ps = createParticleSystem();
    ps.addUFOExplosion(200, 50);
    const particles = ps.getParticles();
    expect(particles.length).toBeGreaterThan(0);
  });

  it('should add player explosion particles', () => {
    const ps = createParticleSystem();
    ps.addPlayerExplosion(240, 500);
    expect(ps.getParticles().length).toBeGreaterThan(0);
  });

  it('should add shield spark particles', () => {
    const ps = createParticleSystem();
    ps.addShieldSparks(150, 400);
    expect(ps.getParticles().length).toBeGreaterThan(0);
  });

  it('should add score popup particle', () => {
    const ps = createParticleSystem();
    ps.addScorePopup(200, 50, 300);
    const particles = ps.getParticles();
    expect(particles.length).toBe(1);
    expect(particles[0].isText).toBe(true);
    expect(particles[0].text).toBe('300');
  });

  it('should update particle positions', () => {
    const ps = createParticleSystem();
    ps.addExplosion(100, 100);
    const before = ps.getParticles()[0];
    const beforeY = before.y;
    ps.update(0.1); // 100ms
    const after = ps.getParticles()[0];
    // Y should change due to velocity + gravity
    expect(after.y).not.toBe(beforeY);
  });

  it('should remove dead particles', () => {
    const ps = createParticleSystem();
    ps.addExplosion(100, 100);
    expect(ps.getParticles().length).toBeGreaterThan(0);
    // Simulate enough time for all to die
    ps.update(10); // 10 seconds
    expect(ps.getParticles().length).toBe(0);
  });

  it('should clear all particles', () => {
    const ps = createParticleSystem();
    ps.addExplosion(100, 100);
    ps.addUFOExplosion(200, 50);
    expect(ps.getParticles().length).toBeGreaterThan(0);
    ps.clear();
    expect(ps.getParticles().length).toBe(0);
  });

  it('should create particles with correct properties', () => {
    const ps = createParticleSystem();
    ps.addExplosion(50, 60, '#ff0000');
    const p = ps.getParticles()[0];
    expect(p.x).toBe(50);
    expect(p.y).toBe(60);
    expect(p.color).toBe('#ff0000');
    expect(p.life).toBeGreaterThan(0);
    expect(p.maxLife).toBeGreaterThan(0);
    expect(p.size).toBeGreaterThan(0);
  });
});

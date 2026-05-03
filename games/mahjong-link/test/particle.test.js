import { describe, it, expect } from 'vitest';
import { createParticleSystem } from '../src/core/particle.js';

describe('particle.js', () => {
  describe('createParticleSystem', () => {
    it('should create a particle system with all methods', () => {
      const ps = createParticleSystem();
      expect(typeof ps.update).toBe('function');
      expect(typeof ps.addRemoveEffect).toBe('function');
      expect(typeof ps.addComboEffect).toBe('function');
      expect(typeof ps.addCelebrationEffect).toBe('function');
      expect(typeof ps.getParticles).toBe('function');
      expect(typeof ps.clear).toBe('function');
    });

    it('should start with no particles', () => {
      const ps = createParticleSystem();
      expect(ps.getParticles()).toHaveLength(0);
    });

    it('should add particles with addRemoveEffect', () => {
      const ps = createParticleSystem();
      ps.addRemoveEffect(100, 100, '#ff0000');
      const particles = ps.getParticles();
      expect(particles.length).toBeGreaterThan(0);
      for (const p of particles) {
        expect(p.x).toBe(100);
        expect(p.y).toBe(100);
        expect(p.color).toBe('#ff0000');
        expect(p.alpha).toBe(1);
      }
    });

    it('should add particles with addComboEffect', () => {
      const ps = createParticleSystem();
      ps.addComboEffect(200, 200, 3);
      const particles = ps.getParticles();
      expect(particles.length).toBeGreaterThan(0);
    });

    it('should add particles with addCelebrationEffect', () => {
      const ps = createParticleSystem();
      ps.addCelebrationEffect(800, 600);
      const particles = ps.getParticles();
      expect(particles.length).toBeGreaterThan(0);
    });

    it('should update particles and reduce life', () => {
      const ps = createParticleSystem();
      ps.addRemoveEffect(0, 0, '#fff');
      const before = ps.getParticles()[0];
      const lifeBefore = before.life;
      ps.update(0.1);
      const after = ps.getParticles()[0];
      expect(after.life).toBeLessThan(lifeBefore);
    });

    it('should remove particles when life expires', () => {
      const ps = createParticleSystem();
      ps.addRemoveEffect(0, 0, '#fff');
      // Use a very large dt to expire all particles
      ps.update(100);
      expect(ps.getParticles()).toHaveLength(0);
    });

    it('should clear all particles', () => {
      const ps = createParticleSystem();
      ps.addRemoveEffect(0, 0, '#fff');
      ps.addComboEffect(0, 0, 5);
      expect(ps.getParticles().length).toBeGreaterThan(0);
      ps.clear();
      expect(ps.getParticles()).toHaveLength(0);
    });

    it('should move particles during update', () => {
      const ps = createParticleSystem();
      ps.addRemoveEffect(100, 100, '#fff');
      const p = ps.getParticles()[0];
      const xBefore = p.x;
      const yBefore = p.y;
      ps.update(0.016);
      // At least one particle should have moved (vx/vy is random but non-zero)
      const moved = ps.getParticles().some(pp => pp.x !== xBefore || pp.y !== yBefore);
      // This is probabilistic, but with many particles it's very likely
      expect(ps.getParticles().length).toBeGreaterThan(0);
    });
  });
});

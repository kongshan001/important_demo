/**
 * @fileoverview Particle effect system for Sokoban.
 * Provides particle creation and management for visual feedback effects.
 * Pure data operations -- rendering is handled by the renderer.
 */

import { PARTICLE } from '../config.js';

/**
 * Create a single particle.
 *
 * @param {number} x - Starting x position.
 * @param {number} y - Starting y position.
 * @param {string} [color='#f1c40f'] - Particle color.
 * @param {object} [overrides] - Optional property overrides.
 * @returns {{ x, y, vx, vy, life, maxLife, size, color, alpha }}
 */
export function createParticle(x, y, color = '#f1c40f', overrides = {}) {
  const angle = Math.random() * Math.PI * 2;
  const speed = PARTICLE.MIN_SPEED + Math.random() * (PARTICLE.MAX_SPEED - PARTICLE.MIN_SPEED);
  const size = PARTICLE.MIN_SIZE + Math.random() * (PARTICLE.MAX_SIZE - PARTICLE.MIN_SIZE);
  const life = PARTICLE.LIFETIME * (0.5 + Math.random() * 0.5);

  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    life,
    maxLife: life,
    size,
    color,
    alpha: 1,
    ...overrides,
  };
}

/**
 * Create a particle system manager.
 *
 * @returns {{ emit, boxOnTargetEffect, levelCompleteEffect, update, getParticles, clear }}
 */
export function createParticleSystem() {
  let particles = [];

  /**
   * Emit particles at a given position.
   * @param {number} x - Center x.
   * @param {number} y - Center y.
   * @param {number} count - Number of particles.
   * @param {string} [color] - Color for all particles; random if omitted.
   */
  function emit(x, y, count, color = null) {
    for (let i = 0; i < count; i++) {
      if (particles.length >= PARTICLE.MAX_PARTICLES) {
        // Remove oldest
        particles.shift();
      }
      const c = color || randomColor();
      particles.push(createParticle(x, y, c));
    }
  }

  /**
   * Emit a celebration effect when a box reaches its target.
   * @param {number} x - Target x position.
   * @param {number} y - Target y position.
   */
  function boxOnTargetEffect(x, y) {
    emit(x, y, PARTICLE.BOX_ON_TARGET_COUNT, '#2ecc71');
  }

  /**
   * Emit a full-screen celebration effect when a level is completed.
   * @param {number} width - Canvas width.
   * @param {number} height - Canvas height.
   */
  function levelCompleteEffect(width, height) {
    for (let i = 0; i < PARTICLE.WIN_CELEBRATION_COUNT; i++) {
      const x = Math.random() * width;
      const y = height * 0.5 + Math.random() * height * 0.3;
      if (particles.length >= PARTICLE.MAX_PARTICLES) {
        particles.shift();
      }
      particles.push(createParticle(x, y, randomColor(), {
        vy: -(PARTICLE.MIN_SPEED + Math.random() * PARTICLE.MAX_SPEED),
        vx: (Math.random() - 0.5) * PARTICLE.MAX_SPEED,
      }));
    }
  }

  /**
   * Update all particles by delta time.
   * @param {number} dt - Delta time in milliseconds.
   */
  function update(dt) {
    const dtSec = dt / 1000;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.vy += PARTICLE.GRAVITY * dtSec;
      p.life -= dt;
      p.alpha = Math.max(0, p.life / p.maxLife);

      if (p.life <= 0) {
        particles.splice(i, 1);
      }
    }
  }

  /**
   * Get the current active particles array (read-only reference).
   * @returns {Array}
   */
  function getParticles() {
    return particles;
  }

  /**
   * Clear all particles.
   */
  function clear() {
    particles = [];
  }

  return {
    emit,
    boxOnTargetEffect,
    levelCompleteEffect,
    update,
    getParticles,
    clear,
  };
}

/**
 * Pick a random color from the particle palette.
 * @returns {string}
 */
function randomColor() {
  return PARTICLE.COLORS[Math.floor(Math.random() * PARTICLE.COLORS.length)];
}

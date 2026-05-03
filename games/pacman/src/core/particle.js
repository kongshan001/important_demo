/**
 * @fileoverview Particle effect system for Pac-Man.
 * Provides a factory-based particle system for eat-dot, eat-ghost,
 * death, and score float effects. Core logic is pure (no DOM dependency).
 */

import { PARTICLE } from '../config.js';

/**
 * Create a single particle.
 *
 * @param {number} x - Starting x position.
 * @param {number} y - Starting y position.
 * @param {number} vx - X velocity.
 * @param {number} vy - Y velocity.
 * @param {number} size - Particle size.
 * @param {string} color - Particle color.
 * @param {number} lifetime - Lifetime in ms.
 * @returns {{ x, y, vx, vy, size, color, lifetime, age, alive }}
 */
export function createParticle(x, y, vx, vy, size, color, lifetime) {
  return {
    x,
    y,
    vx,
    vy,
    size,
    color,
    lifetime,
    age: 0,
    alive: true,
  };
}

/**
 * Create a score float particle (text that floats upward).
 *
 * @param {number} x - X position.
 * @param {number} y - Y position.
 * @param {number} score - Score value to display.
 * @param {string} color - Text color.
 * @param {number} lifetime - Float duration in ms.
 * @returns {{ x, y, vx, vy, score, color, lifetime, age, alive, type }}
 */
export function createScoreFloat(x, y, score, color, lifetime) {
  return {
    x,
    y,
    vx: 0,
    vy: -PARTICLE.SCORE_FLOAT_SPEED,
    score,
    color,
    lifetime,
    age: 0,
    alive: true,
    type: 'scoreFloat',
  };
}

/**
 * Create a particle system (factory function pattern).
 *
 * @returns {{ update, addEatDotEffect, addEatGhostEffect, addDeathEffect,
 *             addScoreFloat, getParticles, clear }}
 */
export function createParticleSystem() {
  let particles = [];

  /**
   * Update all particles by delta time.
   * @param {number} dt - Delta time in ms.
   */
  function update(dt) {
    particles = particles
      .map((p) => {
        const newAge = p.age + dt;
        if (newAge >= p.lifetime) {
          return { ...p, alive: false, age: newAge };
        }
        const dtSec = dt / 1000;
        return {
          ...p,
          x: p.x + p.vx * dtSec,
          y: p.y + p.vy * dtSec,
          vy: p.vy + (p.type !== 'scoreFloat' ? PARTICLE.GRAVITY * dtSec : 0),
          age: newAge,
        };
      })
      .filter((p) => p.alive);

    // Enforce max particles
    if (particles.length > PARTICLE.MAX_PARTICLES) {
      particles = particles.slice(particles.length - PARTICLE.MAX_PARTICLES);
    }
  }

  /**
   * Generate random number in range.
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  /**
   * Add eat-dot particle burst effect.
   * @param {number} x - Center x.
   * @param {number} y - Center y.
   */
  function addEatDotEffect(x, y) {
    for (let i = 0; i < PARTICLE.EAT_DOT_COUNT; i++) {
      const angle = (Math.PI * 2 * i) / PARTICLE.EAT_DOT_COUNT;
      const speed = randRange(PARTICLE.MIN_SPEED, PARTICLE.MAX_SPEED);
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const size = randRange(PARTICLE.MIN_SIZE, PARTICLE.MAX_SIZE);
      const color = PARTICLE.COLORS[Math.floor(Math.random() * PARTICLE.COLORS.length)];
      particles.push(createParticle(x, y, vx, vy, size, color, PARTICLE.LIFETIME));
    }
  }

  /**
   * Add eat-ghost explosion effect.
   * @param {number} x - Center x.
   * @param {number} y - Center y.
   */
  function addEatGhostEffect(x, y) {
    for (let i = 0; i < PARTICLE.EAT_GHOST_COUNT; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = randRange(PARTICLE.MIN_SPEED, PARTICLE.MAX_SPEED);
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const size = randRange(PARTICLE.MIN_SIZE, PARTICLE.MAX_SIZE);
      const color = PARTICLE.COLORS[Math.floor(Math.random() * PARTICLE.COLORS.length)];
      particles.push(createParticle(x, y, vx, vy, size, color, PARTICLE.LIFETIME));
    }
  }

  /**
   * Add Pac-Man death effect.
   * @param {number} x - Center x.
   * @param {number} y - Center y.
   */
  function addDeathEffect(x, y) {
    for (let i = 0; i < PARTICLE.DEATH_COUNT; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = randRange(PARTICLE.MIN_SPEED, PARTICLE.MAX_SPEED * 1.5);
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const size = randRange(PARTICLE.MIN_SIZE, PARTICLE.MAX_SIZE);
      particles.push(createParticle(x, y, vx, vy, size, PARTICLE.DEATH_COLOR, PARTICLE.LIFETIME));
    }
  }

  /**
   * Add a score float particle.
   * @param {number} x
   * @param {number} y
   * @param {number} score
   */
  function addScoreFloat(x, y, score) {
    particles.push(createScoreFloat(x, y, score, PARTICLE.SCORE_FLOAT_COLOR, PARTICLE.LIFETIME));
  }

  /**
   * Get current active particles.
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
    update,
    addEatDotEffect,
    addEatGhostEffect,
    addDeathEffect,
    addScoreFloat,
    getParticles,
    clear,
  };
}

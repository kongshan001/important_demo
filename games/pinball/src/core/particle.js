/**
 * @fileoverview Particle system for visual effects.
 * Manages spark particles and score float particles.
 */

import {
  PARTICLE_MAX_COUNT,
  PARTICLE_SPARK_COUNT,
  PARTICLE_SPARK_LIFE,
  PARTICLE_SPARK_MIN_SPEED,
  PARTICLE_SPARK_MAX_SPEED,
  PARTICLE_SPARK_MIN_SIZE,
  PARTICLE_SPARK_MAX_SIZE,
  PARTICLE_FLOAT_LIFE,
  PARTICLE_FLIPPER_SPARK_COUNT,
  PARTICLE_SPARK_COLOR,
  SCORE_FLOAT_COLOR,
  COMBO_TEXT_COLOR,
} from '../config.js';

import { vec2, vecScale, vecNormalize, vecLength } from './physics.js';

/**
 * Create a single spark particle.
 * @param {number} x - Origin X
 * @param {number} y - Origin Y
 * @param {string} [color]
 * @returns {object} Particle
 */
function createSparkParticle(x, y, color) {
  const angle = Math.random() * Math.PI * 2;
  const speed = PARTICLE_SPARK_MIN_SPEED + Math.random() * (PARTICLE_SPARK_MAX_SPEED - PARTICLE_SPARK_MIN_SPEED);
  const size = PARTICLE_SPARK_MIN_SIZE + Math.random() * (PARTICLE_SPARK_MAX_SIZE - PARTICLE_SPARK_MIN_SIZE);

  return {
    type: 'spark',
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    size,
    color: color || PARTICLE_SPARK_COLOR,
    life: PARTICLE_SPARK_LIFE,
    maxLife: PARTICLE_SPARK_LIFE,
    active: true,
  };
}

/**
 * Create a score float particle.
 * @param {number} x - Origin X
 * @param {number} y - Origin Y
 * @param {number} score - Score value to display
 * @param {string} [color]
 * @returns {object} Particle
 */
function createFloatParticle(x, y, score, color) {
  return {
    type: 'float',
    x,
    y,
    vx: 0,
    vy: -60,
    size: 0,
    color: color || SCORE_FLOAT_COLOR,
    text: String(score),
    life: PARTICLE_FLOAT_LIFE,
    maxLife: PARTICLE_FLOAT_LIFE,
    active: true,
  };
}

/**
 * Create a combo float particle.
 * @param {number} x - Origin X
 * @param {number} y - Origin Y
 * @param {number} multiplier - Combo multiplier
 * @returns {object} Particle
 */
function createComboParticle(x, y, multiplier) {
  return {
    type: 'combo',
    x,
    y,
    vx: 0,
    vy: -40,
    size: 0,
    color: COMBO_TEXT_COLOR,
    text: `x${multiplier}`,
    life: PARTICLE_FLOAT_LIFE * 1.5,
    maxLife: PARTICLE_FLOAT_LIFE * 1.5,
    active: true,
  };
}

/**
 * Create a particle system.
 * @param {object} [options]
 * @param {number} [options.maxCount] - Maximum particles
 * @returns {object} Particle system
 */
export function createParticleSystem(options = {}) {
  const maxCount = options.maxCount || PARTICLE_MAX_COUNT;
  let particles = [];

  return {
    /**
     * Emit spark particles at a position.
     * @param {number} x
     * @param {number} y
     * @param {number} [count]
     * @param {string} [color]
     */
    emitSparks(x, y, count, color) {
      const n = count || PARTICLE_SPARK_COUNT;
      for (let i = 0; i < n; i++) {
        if (particles.length >= maxCount) {
          // Recycle oldest particle
          const oldest = particles.findIndex(p => p.active);
          if (oldest !== -1) {
            particles[oldest] = createSparkParticle(x, y, color);
          }
        } else {
          particles.push(createSparkParticle(x, y, color));
        }
      }
    },

    /**
     * Emit flipper sparks.
     * @param {number} x
     * @param {number} y
     */
    emitFlipperSparks(x, y) {
      this.emitSparks(x, y, PARTICLE_FLIPPER_SPARK_COUNT);
    },

    /**
     * Emit a score float particle.
     * @param {number} x
     * @param {number} y
     * @param {number} score
     */
    emitScoreFloat(x, y, score) {
      if (particles.length >= maxCount) {
        const oldest = particles.findIndex(p => p.active);
        if (oldest !== -1) {
          particles[oldest] = createFloatParticle(x, y, score);
        }
      } else {
        particles.push(createFloatParticle(x, y, score));
      }
    },

    /**
     * Emit a combo multiplier float.
     * @param {number} x
     * @param {number} y
     * @param {number} multiplier
     */
    emitComboFloat(x, y, multiplier) {
      if (particles.length >= maxCount) {
        const oldest = particles.findIndex(p => p.active);
        if (oldest !== -1) {
          particles[oldest] = createComboParticle(x, y, multiplier);
        }
      } else {
        particles.push(createComboParticle(x, y, multiplier));
      }
    },

    /**
     * Update all particles.
     * @param {number} dt - Delta time in seconds
     */
    update(dt) {
      for (const p of particles) {
        if (!p.active) continue;

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;

        if (p.life <= 0) {
          p.active = false;
        }
      }

      // Periodically clean up inactive particles
      if (particles.length > maxCount * 0.75) {
        particles = particles.filter(p => p.active);
      }
    },

    /**
     * Get all active particles.
     * @returns {Array<object>}
     */
    getParticles() {
      return particles.filter(p => p.active);
    },

    /**
     * Get particle count.
     * @returns {number}
     */
    getCount() {
      return particles.filter(p => p.active).length;
    },

    /**
     * Clear all particles.
     */
    clear() {
      particles = [];
    },

    /**
     * Reset particle system.
     */
    reset() {
      particles = [];
    },
  };
}

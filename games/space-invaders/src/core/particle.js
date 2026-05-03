/**
 * @fileoverview Particle effect system for explosions and sparks.
 */

import {
  PARTICLE_ALIEN_COUNT,
  PARTICLE_UFO_COUNT,
  PARTICLE_PLAYER_COUNT,
  PARTICLE_SPARK_COUNT,
  PARTICLE_LIFE,
  PARTICLE_MIN_SPEED,
  PARTICLE_MAX_SPEED,
  PARTICLE_MIN_SIZE,
  PARTICLE_MAX_SIZE,
  PARTICLE_MAX_COUNT,
  PARTICLE_GRAVITY,
  EXPLOSION_COLOR,
  PLAYER_COLOR,
  SHIELD_COLOR,
  UFO_COLOR,
} from '../config.js';

/**
 * Create a single particle with random velocity.
 * @param {number} x - Spawn X
 * @param {number} y - Spawn Y
 * @param {string} color - Particle color
 * @param {number} [life] - Lifetime in seconds
 * @returns {object} Particle object
 */
function createParticle(x, y, color, life = PARTICLE_LIFE) {
  const angle = Math.random() * Math.PI * 2;
  const speed = PARTICLE_MIN_SPEED + Math.random() * (PARTICLE_MAX_SPEED - PARTICLE_MIN_SPEED);
  const size = PARTICLE_MIN_SIZE + Math.random() * (PARTICLE_MAX_SIZE - PARTICLE_MIN_SIZE);
  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    life,
    maxLife: life,
    color,
    size,
  };
}

/**
 * Create a particle system factory.
 * @returns {object} Particle system API
 */
export function createParticleSystem() {
  let particles = [];

  /**
   * Add an alien explosion effect.
   * @param {number} x - Center X
   * @param {number} y - Center Y
   * @param {string} [color] - Explosion color
   */
  function addExplosion(x, y, color = EXPLOSION_COLOR) {
    for (let i = 0; i < PARTICLE_ALIEN_COUNT; i++) {
      particles.push(createParticle(x, y, color));
    }
  }

  /**
   * Add a UFO explosion effect (larger).
   * @param {number} x - Center X
   * @param {number} y - Center Y
   */
  function addUFOExplosion(x, y) {
    for (let i = 0; i < PARTICLE_UFO_COUNT; i++) {
      particles.push(createParticle(x, y, UFO_COLOR));
    }
  }

  /**
   * Add a player ship explosion effect.
   * @param {number} x - Center X
   * @param {number} y - Center Y
   */
  function addPlayerExplosion(x, y) {
    for (let i = 0; i < PARTICLE_PLAYER_COUNT; i++) {
      particles.push(createParticle(x, y, PLAYER_COLOR));
    }
  }

  /**
   * Add shield spark particles.
   * @param {number} x - Hit X
   * @param {number} y - Hit Y
   */
  function addShieldSparks(x, y) {
    for (let i = 0; i < PARTICLE_SPARK_COUNT; i++) {
      particles.push(createParticle(x, y, SHIELD_COLOR, PARTICLE_LIFE * 0.5));
    }
  }

  /**
   * Add a floating score text particle (for UFO).
   * @param {number} x - X position
   * @param {number} y - Y position
   * @param {number} score - Score value to display
   */
  function addScorePopup(x, y, score) {
    particles.push({
      x,
      y,
      vx: 0,
      vy: -30,
      life: 1.0,
      maxLife: 1.0,
      color: UFO_COLOR,
      size: 0,
      isText: true,
      text: String(score),
    });
  }

  /**
   * Update all particles.
   * @param {number} dt - Delta time in seconds
   */
  function update(dt) {
    // Trim excess particles
    if (particles.length > PARTICLE_MAX_COUNT) {
      particles = particles.slice(-PARTICLE_MAX_COUNT);
    }

    particles = particles.filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += PARTICLE_GRAVITY * dt;
      p.life -= dt;
      return p.life > 0;
    });
  }

  /**
   * Get all active particles.
   * @returns {Array<object>}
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
    getParticles,
    addExplosion,
    addUFOExplosion,
    addPlayerExplosion,
    addShieldSparks,
    addScorePopup,
    clear,
  };
}

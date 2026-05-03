/**
 * @fileoverview Particle effects system for Tic-Tac-Toe.
 * Pure functions for creating and updating particles.
 * Rendering is handled separately by the renderer.
 */

import {
  PARTICLE_COUNT_WIN,
  PARTICLE_COUNT_DRAW,
  PARTICLE_MIN_SPEED,
  PARTICLE_MAX_SPEED,
  PARTICLE_GRAVITY,
  PARTICLE_FADE_RATE,
  PARTICLE_MIN_SIZE,
  PARTICLE_MAX_SIZE,
  PARTICLE_COLORS_WIN,
  PARTICLE_COLORS_DRAW,
  PARTICLE_LIFETIME,
} from '../config.js';

/**
 * Create a single particle object.
 * @param {number} x - Initial X position.
 * @param {number} y - Initial Y position.
 * @param {string} color - Particle color.
 * @param {number} [lifetime=PARTICLE_LIFETIME] - Particle lifetime in ms.
 * @returns {Object} Particle state.
 */
export function createParticle(x, y, color, lifetime) {
  const angle = Math.random() * Math.PI * 2;
  const speed = PARTICLE_MIN_SPEED + Math.random() * (PARTICLE_MAX_SPEED - PARTICLE_MIN_SPEED);
  const size = PARTICLE_MIN_SIZE + Math.random() * (PARTICLE_MAX_SIZE - PARTICLE_MIN_SIZE);
  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    size,
    color,
    alpha: 1,
    life: 0,
    maxLife: lifetime || PARTICLE_LIFETIME,
    active: true,
  };
}

/**
 * Create a burst of particles for a win celebration.
 * @param {number} centerX - Center X of the burst.
 * @param {number} centerY - Center Y of the burst.
 * @returns {Array<Object>} Array of particle objects.
 */
export function createWinParticles(centerX, centerY) {
  const particles = [];
  for (let i = 0; i < PARTICLE_COUNT_WIN; i++) {
    const color = PARTICLE_COLORS_WIN[i % PARTICLE_COLORS_WIN.length];
    particles.push(createParticle(centerX, centerY, color));
  }
  return particles;
}

/**
 * Create a burst of particles for a draw.
 * @param {number} centerX - Center X of the burst.
 * @param {number} centerY - Center Y of the burst.
 * @returns {Array<Object>} Array of particle objects.
 */
export function createDrawParticles(centerX, centerY) {
  const particles = [];
  for (let i = 0; i < PARTICLE_COUNT_DRAW; i++) {
    const color = PARTICLE_COLORS_DRAW[i % PARTICLE_COLORS_DRAW.length];
    particles.push(createParticle(centerX, centerY, color));
  }
  return particles;
}

/**
 * Update a single particle's position and state.
 * @param {Object} particle - Particle to update.
 * @param {number} deltaTime - Time elapsed since last update in ms.
 * @returns {Object} Updated particle.
 */
export function updateParticle(particle, deltaTime) {
  if (!particle.active) return particle;

  const dt = deltaTime / 16; // normalize to ~60fps
  const newX = particle.x + particle.vx * dt;
  const newY = particle.y + particle.vy * dt;
  const newVy = particle.vy + PARTICLE_GRAVITY * dt;
  const newLife = particle.life + deltaTime;
  const newAlpha = Math.max(0, 1 - (newLife / particle.maxLife));

  return {
    ...particle,
    x: newX,
    y: newY,
    vy: newVy,
    life: newLife,
    alpha: newAlpha,
    active: newLife < particle.maxLife && newAlpha > 0,
  };
}

/**
 * Update all particles in an array.
 * @param {Array<Object>} particles - Array of particle objects.
 * @param {number} deltaTime - Time elapsed in ms.
 * @returns {Array<Object>} Updated particle array.
 */
export function updateParticles(particles, deltaTime) {
  return particles.map((p) => updateParticle(p, deltaTime));
}

/**
 * Remove inactive particles from the array.
 * @param {Array<Object>} particles - Array of particle objects.
 * @returns {Array<Object>} Filtered array with only active particles.
 */
export function removeDeadParticles(particles) {
  return particles.filter((p) => p.active);
}

/**
 * Check if any particles are still active.
 * @param {Array<Object>} particles - Array of particle objects.
 * @returns {boolean} True if any particle is active.
 */
export function hasActiveParticles(particles) {
  return particles.some((p) => p.active);
}

/**
 * particle.js - Particle and ParticleSystem
 *
 * Lightweight particle effects for brick destruction.
 * Particles are simple data objects; the system manages lifecycle.
 */

import {
  PARTICLES_PER_BRICK,
  PARTICLE_MAX_TOTAL,
  PARTICLE_LIFE_MIN,
  PARTICLE_LIFE_MAX,
  PARTICLE_SPEED_MIN,
  PARTICLE_SPEED_MAX,
} from '../config.js';

/**
 * Single particle instance.
 * Uses a simple integer life counter (frames) to avoid floating-point drift.
 */
export class Particle {
  /**
   * @param {number} x
   * @param {number} y
   * @param {number} vx
   * @param {number} vy
   * @param {string} color   - CSS color string
   * @param {number} life    - frames until death
   */
  constructor(x, y, vx, vy, color, life) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.life = life;
    this.maxLife = life;
    this.alive = true;
  }

  /** Advance one frame. */
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.05; // tiny gravity
    this.life--;
    if (this.life <= 0) {
      this.alive = false;
    }
  }

  /** Opacity based on remaining life (1 -> 0). */
  get opacity() {
    return Math.max(0, this.life / this.maxLife);
  }
}

// ── Pure helper ─────────────────────────────────────────

/**
 * Create an explosion of particles at a given point.
 *
 * @param {number} cx       - center x
 * @param {number} cy       - center y
 * @param {string} color    - base color
 * @param {number} [count]  - number of particles (default PARTICLES_PER_BRICK)
 * @returns {Particle[]}
 */
export function createExplosion(cx, cy, color, count = PARTICLES_PER_BRICK) {
  const particles = [];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = PARTICLE_SPEED_MIN + Math.random() * (PARTICLE_SPEED_MAX - PARTICLE_SPEED_MIN);
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    const life = PARTICLE_LIFE_MIN + Math.floor(Math.random() * (PARTICLE_LIFE_MAX - PARTICLE_LIFE_MIN));
    particles.push(new Particle(cx, cy, vx, vy, color, life));
  }
  return particles;
}

/**
 * ParticleSystem manages a pool of particles.
 * Keeps total count under PARTICLE_MAX_TOTAL.
 */
export class ParticleSystem {
  constructor() {
    /** @type {Particle[]} */
    this.particles = [];
  }

  /** Add particles from an explosion, respecting the global cap. */
  emit(particles) {
    const space = PARTICLE_MAX_TOTAL - this.particles.length;
    if (space <= 0) return;
    this.particles.push(...particles.slice(0, space));
  }

  /** Update all living particles, remove dead ones. */
  update() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].update();
      if (!this.particles[i].alive) {
        // Swap-and-pop for O(1) removal
        this.particles[i] = this.particles[this.particles.length - 1];
        this.particles.pop();
      }
    }
  }

  /** Remove all particles. */
  clear() {
    this.particles.length = 0;
  }

  get count() {
    return this.particles.length;
  }
}

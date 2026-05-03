/**
 * Particle and ParticleSystem Classes
 * Particle handles individual particle state and lifecycle.
 * ParticleSystem manages spawning, updating, and rendering all particles.
 */
import {
  PARTICLE_MAX_COUNT,
  DEATH_PARTICLE_COUNT,
  CELEBRATION_PARTICLE_COUNT,
  PARTICLE_MIN_LIFETIME,
  PARTICLE_MAX_LIFETIME,
  PARTICLE_MIN_SPEED,
  PARTICLE_MAX_SPEED,
  BIRD_COLOR
} from '../config.js';

export class Particle {
  /**
   * @param {number} x - Starting X position
   * @param {number} y - Starting Y position
   * @param {number} vx - X velocity
   * @param {number} vy - Y velocity
   * @param {string} color - Particle color
   * @param {number} lifetime - Time to live in seconds
   */
  constructor(x, y, vx, vy, color, lifetime) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.lifetime = lifetime;
    this.maxLifetime = lifetime;
    this.alive = true;
    this.size = 3 + Math.random() * 3;
  }

  /**
   * Update particle position and reduce lifetime.
   * @param {number} dt - Delta time in seconds
   */
  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.lifetime -= dt;

    if (this.lifetime <= 0) {
      this.alive = false;
    }
  }

  /**
   * Get current opacity based on remaining lifetime.
   * @returns {number} Opacity between 0 and 1
   */
  getOpacity() {
    if (this.maxLifetime === 0) return 0;
    return Math.max(0, this.lifetime / this.maxLifetime);
  }
}

export class ParticleSystem {
  /**
   * Create an empty particle system.
   */
  constructor() {
    this.particles = [];
  }

  /**
   * Spawn multiple particles at a given position.
   * @param {number} x - Spawn center X
   * @param {number} y - Spawn center Y
   * @param {number} count - Number of particles to spawn
   * @param {string[]} colors - Array of possible colors
   * @param {{ minSpeed: number, maxSpeed: number, minLifetime: number, maxLifetime: number }} options
   */
  spawn(x, y, count, colors, options = {}) {
    const {
      minSpeed = PARTICLE_MIN_SPEED,
      maxSpeed = PARTICLE_MAX_SPEED,
      minLifetime = PARTICLE_MIN_LIFETIME,
      maxLifetime = PARTICLE_MAX_LIFETIME
    } = options;

    // Respect particle count limit
    const available = PARTICLE_MAX_COUNT - this.particles.length;
    const toSpawn = Math.min(count, available);

    for (let i = 0; i < toSpawn; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const color = colors[Math.floor(Math.random() * colors.length)];
      const lifetime = minLifetime + Math.random() * (maxLifetime - minLifetime);

      this.particles.push(new Particle(x, y, vx, vy, color, lifetime));
    }
  }

  /**
   * Spawn death explosion effect: many particles flying outward.
   * @param {number} x - Bird X position
   * @param {number} y - Bird Y position
   */
  deathExplosion(x, y) {
    this.spawn(x, y, DEATH_PARTICLE_COUNT, [
      BIRD_COLOR, '#FF6B35', '#FFD700', '#FFFFFF'
    ], {
      minSpeed: 80,
      maxSpeed: 280,
      minLifetime: 0.4,
      maxLifetime: 1.2
    });
  }

  /**
   * Spawn score celebration effect: fewer particles flying upward.
   * @param {number} x - Pipe gap center X
   * @param {number} y - Pipe gap center Y
   */
  scoreCelebration(x, y) {
    this.spawn(x, y, CELEBRATION_PARTICLE_COUNT, [
      '#FFD700', '#FF6B35', '#2ECC40'
    ], {
      minSpeed: 40,
      maxSpeed: 150,
      minLifetime: 0.3,
      maxLifetime: 0.8
    });
  }

  /**
   * Update all particles, removing dead ones.
   * @param {number} dt - Delta time in seconds
   */
  update(dt) {
    for (const p of this.particles) {
      p.update(dt);
    }
    this.particles = this.particles.filter(p => p.alive);
  }

  /**
   * Render all alive particles.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    for (const p of this.particles) {
      const opacity = p.getOpacity();
      ctx.globalAlpha = opacity;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Clear all particles.
   */
  clear() {
    this.particles = [];
  }
}

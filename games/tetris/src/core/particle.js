/**
 * @fileoverview Particle system for visual effects.
 * Provides line-clear explosion effects and game-over effects.
 */

import { PARTICLE_CONFIG, CELL_SIZE, CANVAS_WIDTH, CANVAS_HEIGHT } from '../config.js';

/**
 * Create a single particle.
 * @param {number} x - Initial X position
 * @param {number} y - Initial Y position
 * @param {string} [color='#ffffff'] - Particle color
 * @returns {{ x: number, y: number, vx: number, vy: number, color: string, life: number, maxLife: number, size: number, update: (dt: number) => void, isAlive: () => boolean }}
 */
export function createParticle(x, y, color = '#ffffff') {
  const angle = Math.random() * Math.PI * 2;
  const speed = PARTICLE_CONFIG.MIN_SPEED + Math.random() * (PARTICLE_CONFIG.MAX_SPEED - PARTICLE_CONFIG.MIN_SPEED);
  const size = PARTICLE_CONFIG.MIN_SIZE + Math.random() * (PARTICLE_CONFIG.MAX_SIZE - PARTICLE_CONFIG.MIN_SIZE);

  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    color,
    life: PARTICLE_CONFIG.LIFETIME,
    maxLife: PARTICLE_CONFIG.LIFETIME,
    size,

    /**
     * Update particle position and lifetime.
     * @param {number} dt - Delta time in seconds
     */
    update(dt) {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.vy += PARTICLE_CONFIG.GRAVITY * dt;
      this.life -= dt;
    },

    /**
     * Check if particle is still alive.
     * @returns {boolean}
     */
    isAlive() {
      return this.life > 0;
    },

    /**
     * Get current opacity based on remaining lifetime.
     * @returns {number} Opacity between 0 and 1
     */
    getOpacity() {
      return Math.max(0, this.life / this.maxLife);
    },
  };
}

/**
 * Create a particle system.
 * @returns {{ particles: () => object[], emit: (x: number, y: number, count: number, color?: string) => void, lineClearEffect: (x: number, y: number, width: number) => void, gameOverEffect: () => void, update: (dt: number) => void, clear: () => void }}
 */
export function createParticleSystem() {
  /** @type {object[]} */
  let particles = [];

  return {
    /**
     * Get all alive particles.
     * @returns {object[]}
     */
    particles() {
      return particles.filter(p => p.isAlive());
    },

    /**
     * Emit particles at a position.
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {number} count - Number of particles
     * @param {string} [color='#ffffff'] - Particle color
     */
    emit(x, y, count, color = '#ffffff') {
      for (let i = 0; i < count; i++) {
        particles.push(createParticle(x, y, color));
      }
    },

    /**
     * Create a line-clear explosion effect.
     * @param {number} x - Starting X
     * @param {number} row - Row that was cleared (in grid coords)
     * @param {number} width - Width of the playfield in cells
     */
    lineClearEffect(x, row, width) {
      const colors = ['#00f0f0', '#f0f000', '#a000f0', '#00f000', '#f00000', '#0000f0', '#f0a000'];
      for (let col = 0; col < width; col++) {
        const px = x + col * CELL_SIZE + CELL_SIZE / 2;
        const py = row * CELL_SIZE + CELL_SIZE / 2;
        for (let i = 0; i < PARTICLE_CONFIG.PARTICLES_PER_CELL; i++) {
          const color = colors[Math.floor(Math.random() * colors.length)];
          particles.push(createParticle(px, py, color));
        }
      }
    },

    /**
     * Create a game-over effect.
     */
    gameOverEffect() {
      const colors = ['#ff0000', '#ff4444', '#ff6666', '#ff8888'];
      for (let i = 0; i < PARTICLE_CONFIG.GAME_OVER_COUNT; i++) {
        const x = Math.random() * CANVAS_WIDTH;
        const y = Math.random() * CANVAS_HEIGHT;
        const color = colors[Math.floor(Math.random() * colors.length)];
        particles.push(createParticle(x, y, color));
      }
    },

    /**
     * Update all particles.
     * @param {number} dt - Delta time in seconds
     */
    update(dt) {
      for (const p of particles) {
        p.update(dt);
      }
      // Remove dead particles periodically
      if (particles.length > PARTICLE_CONFIG.MAX_PARTICLES) {
        particles = particles.filter(p => p.isAlive());
      }
    },

    /**
     * Remove all particles.
     */
    clear() {
      particles = [];
    },
  };
}

import { PARTICLE, RENDER } from '../config.js';

/**
 * Create a single particle.
 * @param {number} x
 * @param {number} y
 * @param {number} speed
 * @param {number} life - in seconds
 * @param {string} color
 * @returns {object} particle object
 */
function createParticle(x, y, speed, life, color) {
  const angle = Math.random() * Math.PI * 2;
  const size = PARTICLE.MIN_SIZE + Math.random() * (PARTICLE.MAX_SIZE - PARTICLE.MIN_SIZE);
  return {
    x,
    y,
    vx: Math.cos(angle) * speed * (0.5 + Math.random()),
    vy: Math.sin(angle) * speed * (0.5 + Math.random()),
    life,
    maxLife: life,
    size,
    color,
    alpha: 1,
  };
}

/**
 * Create a particle system factory.
 * @returns {{ update, addRemoveEffect, addComboEffect, addCelebrationEffect, getParticles, clear }}
 */
export function createParticleSystem() {
  let particles = [];

  /**
   * Update all particles by delta time.
   * @param {number} dt - delta time in seconds
   */
  function update(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += PARTICLE.GRAVITY * dt;
      p.life -= dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
      p.size *= 0.99;

      if (p.life <= 0) {
        particles.splice(i, 1);
      }
    }
  }

  /**
   * Add removal burst particles at a grid position.
   * @param {number} x - canvas x
   * @param {number} y - canvas y
   * @param {string} color
   */
  function addRemoveEffect(x, y, color) {
    for (let i = 0; i < RENDER.PARTICLE_COUNT_REMOVE; i++) {
      particles.push(createParticle(x, y, PARTICLE.REMOVE_SPEED, PARTICLE.REMOVE_LIFE, color));
    }
  }

  /**
   * Add combo burst particles.
   * @param {number} x
   * @param {number} y
   * @param {number} combo
   */
  function addComboEffect(x, y, combo) {
    const count = RENDER.PARTICLE_COUNT_COMBO + combo * 5;
    const colors = ['#ffcc44', '#ff8844', '#ff4466', '#44ccff'];
    for (let i = 0; i < count; i++) {
      const color = colors[i % colors.length];
      particles.push(createParticle(x, y, PARTICLE.COMBO_SPEED * (1 + combo * 0.3), PARTICLE.COMBO_LIFE, color));
    }
  }

  /**
   * Add celebration particles across the canvas.
   * @param {number} canvasWidth
   * @param {number} canvasHeight
   */
  function addCelebrationEffect(canvasWidth, canvasHeight) {
    const colors = ['#ff4466', '#44ff66', '#4466ff', '#ffcc44', '#ff44ff', '#44ffff'];
    for (let i = 0; i < RENDER.PARTICLE_COUNT_CELEBRATION; i++) {
      const x = Math.random() * canvasWidth;
      const y = Math.random() * canvasHeight * 0.5;
      const color = colors[i % colors.length];
      particles.push(createParticle(x, y, PARTICLE.CELEBRATION_SPEED, PARTICLE.CELEBRATION_LIFE, color));
    }
  }

  /**
   * Get current particles array (for rendering).
   * @returns {object[]}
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
    addRemoveEffect,
    addComboEffect,
    addCelebrationEffect,
    getParticles,
    clear,
  };
}

/**
 * @fileoverview Ball entity.
 * Manages ball position, velocity, trail, and active state.
 */

import {
  BALL_RADIUS, BALL_TRAIL_LENGTH, MAX_BALL_SPEED,
  BALL_COLOR, BALL_GLOW_COLOR,
} from '../config.js';

import { vec2, vecClampLength, vecLength } from './physics.js';

/**
 * Create a ball entity.
 * @param {object} options
 * @param {number} [options.x]
 * @param {number} [options.y]
 * @param {number} [options.radius]
 * @param {string} [options.color]
 * @returns {object} Ball entity
 */
export function createBall(options = {}) {
  const radius = options.radius || BALL_RADIUS;
  const color = options.color || BALL_COLOR;
  const glowColor = options.glowColor || BALL_GLOW_COLOR;

  let x = options.x || 0;
  let y = options.y || 0;
  let vx = 0;
  let vy = 0;
  let active = false;
  let trail = [];

  return {
    type: 'ball',
    radius,

    get x() { return x; },
    set x(val) { x = val; },
    get y() { return y; },
    set y(val) { y = val; },
    get vx() { return vx; },
    set vx(val) { vx = val; },
    get vy() { return vy; },
    set vy(val) { vy = val; },

    /**
     * Check if ball is active (in play).
     * @returns {boolean}
     */
    isActive() {
      return active;
    },

    /**
     * Activate the ball (put into play).
     */
    activate() {
      active = true;
      trail = [];
    },

    /**
     * Deactivate the ball (removed from play).
     */
    deactivate() {
      active = false;
      vx = 0;
      vy = 0;
      trail = [];
    },

    /**
     * Get ball speed.
     * @returns {number}
     */
    getSpeed() {
      return vecLength(vec2(vx, vy));
    },

    /**
     * Set velocity from components.
     * @param {number} newVx
     * @param {number} newVy
     */
    setVelocity(newVx, newVy) {
      const clamped = vecClampLength(vec2(newVx, newVy), MAX_BALL_SPEED);
      vx = clamped.x;
      vy = clamped.y;
    },

    /**
     * Update ball position based on velocity.
     * @param {number} dt - Delta time in seconds
     */
    update(dt) {
      if (!active) return;

      // Record trail
      trail.push({ x, y });
      if (trail.length > BALL_TRAIL_LENGTH) {
        trail.shift();
      }

      x += vx * dt;
      y += vy * dt;
    },

    /**
     * Update position explicitly (for plunger positioning).
     * @param {number} newX
     * @param {number} newY
     */
    setPosition(newX, newY) {
      x = newX;
      y = newY;
    },

    /**
     * Get ball trail (recent positions).
     * @returns {Array<{ x: number, y: number }>}
     */
    getTrail() {
      return [...trail];
    },

    /**
     * Reset ball to initial state.
     */
    reset() {
      x = 0;
      y = 0;
      vx = 0;
      vy = 0;
      active = false;
      trail = [];
    },

    /**
     * Get snapshot for rendering.
     * @returns {object}
     */
    getSnapshot() {
      return {
        type: 'ball',
        x,
        y,
        vx,
        vy,
        radius,
        color,
        glowColor,
        active,
        trail: [...trail],
      };
    },
  };
}

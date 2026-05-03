/**
 * @fileoverview Collision entity factory functions.
 * Bumper (circle), Slingshot (triangle), Wall (rectangle).
 */

import {
  BUMPER_RADIUS, BUMPER_SCORE, BUMPER_SPEED_BOOST, BUMPER_FLASH_DURATION,
  BUMPER_COLOR, BUMPER_HIT_COLOR,
  SLINGSHOT_SCORE, SLINGSHOT_KICK_FORCE, SLINGSHOT_FLASH_DURATION,
  SLINGSHOT_COLOR, SLINGSHOT_HIT_COLOR,
  WALL_COLOR, WALL_SCORE, RESTITUTION,
  NEON_GLOW_INTENSITY,
} from '../config.js';

import {
  circleVsCircle, circleVsRect, circleVsTriangle,
  computeBounceVelocity, computeBumperBounce, computeSlingshotBounce,
} from './collision.js';

// ---------------------------------------------------------------------------
// Bumper (circle collision body)
// ---------------------------------------------------------------------------

/**
 * Create a bumper entity.
 * @param {object} options
 * @param {number} options.x - Center X
 * @param {number} options.y - Center Y
 * @param {number} [options.radius] - Bumper radius
 * @param {number} [options.score] - Score value
 * @param {string} [options.color] - Default color
 * @param {string} [options.hitColor] - Flash color on hit
 * @param {number} [options.speedBoost] - Speed boost on collision
 * @param {number} [options.flashDuration] - Flash duration in ms
 * @returns {object} Bumper entity
 */
export function createBumper(options = {}) {
  const x = options.x || 0;
  const y = options.y || 0;
  const radius = options.radius || BUMPER_RADIUS;
  const score = options.score || BUMPER_SCORE;
  const color = options.color || BUMPER_COLOR;
  const hitColor = options.hitColor || BUMPER_HIT_COLOR;
  const speedBoost = options.speedBoost || BUMPER_SPEED_BOOST;
  const flashDuration = options.flashDuration || BUMPER_FLASH_DURATION;

  let flashTimer = 0;

  return {
    type: 'bumper',
    x,
    y,
    radius,
    score,
    color,
    hitColor,
    speedBoost,
    flashDuration,

    /**
     * Get current render color (flashes on hit).
     * Pure read-only -- does not modify flashTimer.
     * @returns {string}
     */
    getCurrentColor() {
      return flashTimer > 0 ? hitColor : color;
    },

    /**
     * Get current glow intensity (increases on flash).
     * @returns {number}
     */
    getGlowIntensity() {
      return flashTimer > 0 ? NEON_GLOW_INTENSITY * 2 : NEON_GLOW_INTENSITY;
    },

    /**
     * Update bumper state (tick flash timer).
     * @param {number} dt - Delta time in seconds
     */
    update(dt) {
      if (flashTimer > 0) {
        flashTimer = Math.max(0, flashTimer - dt * 1000);
      }
    },

    /**
     * Trigger hit effect.
     */
    hit() {
      flashTimer = flashDuration;
    },

    /**
     * Check collision with a ball.
     * @param {{ x: number, y: number, radius: number }} ball
     * @returns {{ colliding: boolean, normal: { x: number, y: number }, depth: number }}
     */
    checkCollision(ball) {
      return circleVsCircle(
        { x: ball.x, y: ball.y }, ball.radius,
        { x: this.x, y: this.y }, this.radius
      );
    },

    /**
     * Compute bounce response for a ball.
     * @param {{ x: number, y: number }} ballVel - Ball velocity
     * @param {{ x: number, y: number }} normal - Collision normal
     * @returns {{ x: number, y: number }}
     */
    computeBounce(ballVel, normal) {
      return computeBumperBounce(ballVel, normal, RESTITUTION, speedBoost);
    },

    /**
     * Get snapshot for rendering.
     * @returns {object}
     */
    getSnapshot() {
      return {
        type: 'bumper',
        x: this.x,
        y: this.y,
        radius: this.radius,
        color: this.color,
        hitColor: this.hitColor,
        flashTimer,
      };
    },
  };
}

// ---------------------------------------------------------------------------
// Slingshot (triangle collision body)
// ---------------------------------------------------------------------------

/**
 * Create a slingshot entity.
 * @param {object} options
 * @param {[{ x: number, y: number }, { x: number, y: number }, { x: number, y: number }]} options.vertices
 * @param {number} [options.score]
 * @param {string} [options.color]
 * @param {string} [options.hitColor]
 * @param {number} [options.kickForce]
 * @param {number} [options.flashDuration]
 * @returns {object} Slingshot entity
 */
export function createSlingshot(options = {}) {
  const vertices = options.vertices || [
    { x: 0, y: 0 },
    { x: 50, y: 0 },
    { x: 25, y: 50 },
  ];
  const score = options.score || SLINGSHOT_SCORE;
  const color = options.color || SLINGSHOT_COLOR;
  const hitColor = options.hitColor || SLINGSHOT_HIT_COLOR;
  const kickForce = options.kickForce || SLINGSHOT_KICK_FORCE;
  const flashDuration = options.flashDuration || SLINGSHOT_FLASH_DURATION;

  let flashTimer = 0;

  return {
    type: 'slingshot',
    vertices,
    score,
    color,
    hitColor,
    kickForce,
    flashDuration,

    getCurrentColor() {
      return flashTimer > 0 ? hitColor : color;
    },

    /**
     * Update slingshot state (tick flash timer).
     * @param {number} dt - Delta time in seconds
     */
    update(dt) {
      if (flashTimer > 0) {
        flashTimer = Math.max(0, flashTimer - dt * 1000);
      }
    },

    hit() {
      flashTimer = flashDuration;
    },

    /**
     * Check collision with a ball.
     * @param {{ x: number, y: number, radius: number }} ball
     * @returns {{ colliding: boolean, normal: { x: number, y: number }, depth: number }}
     */
    checkCollision(ball) {
      return circleVsTriangle(
        { x: ball.x, y: ball.y }, ball.radius,
        this.vertices
      );
    },

    /**
     * Compute bounce response for a ball.
     * @param {{ x: number, y: number }} ballVel
     * @param {{ x: number, y: number }} normal
     * @returns {{ x: number, y: number }}
     */
    computeBounce(ballVel, normal) {
      return computeSlingshotBounce(ballVel, normal, kickForce);
    },

    getSnapshot() {
      return {
        type: 'slingshot',
        vertices: this.vertices,
        color: this.color,
        hitColor: this.hitColor,
        flashTimer,
      };
    },
  };
}

// ---------------------------------------------------------------------------
// Wall (rectangle collision body)
// ---------------------------------------------------------------------------

/**
 * Create a wall entity.
 * @param {object} options
 * @param {number} options.x - Top-left X
 * @param {number} options.y - Top-left Y
 * @param {number} options.width
 * @param {number} options.height
 * @param {string} [options.color]
 * @param {number} [options.restitution]
 * @returns {object} Wall entity
 */
export function createWall(options = {}) {
  const x = options.x || 0;
  const y = options.y || 0;
  const width = options.width || 10;
  const height = options.height || 10;
  const color = options.color || WALL_COLOR;
  const restitution = options.restitution !== undefined ? options.restitution : RESTITUTION;

  return {
    type: 'wall',
    x,
    y,
    width,
    height,
    color,
    score: WALL_SCORE,
    restitution,

    getCurrentColor() {
      return color;
    },

    hit() {
      // Walls don't flash
    },

    /**
     * Check collision with a ball.
     * @param {{ x: number, y: number, radius: number }} ball
     * @returns {{ colliding: boolean, normal: { x: number, y: number }, depth: number }}
     */
    checkCollision(ball) {
      return circleVsRect(
        { x: ball.x, y: ball.y }, ball.radius,
        { x: this.x, y: this.y, width: this.width, height: this.height }
      );
    },

    /**
     * Compute bounce response for a ball.
     * @param {{ x: number, y: number }} ballVel
     * @param {{ x: number, y: number }} normal
     * @returns {{ x: number, y: number }}
     */
    computeBounce(ballVel, normal) {
      return computeBounceVelocity(ballVel, normal, restitution);
    },

    getSnapshot() {
      return {
        type: 'wall',
        x: this.x,
        y: this.y,
        width: this.width,
        height: this.height,
        color: this.color,
      };
    },
  };
}

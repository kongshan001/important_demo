/**
 * powerup.js - Power-up entity and effect logic
 *
 * Powerups drop from destroyed bricks and fall downward.
 * The player catches them with the paddle to activate effects.
 */

import {
  POWERUP_WIDTH,
  POWERUP_HEIGHT,
  POWERUP_FALL_SPEED,
  POWERUP_DROP_CHANCE,
  POWERUP_COLORS,
  POWERUP_TYPES,
  PADDLE_WIDEN_FACTOR,
  PADDLE_WIDEN_DURATION,
  BALL_SLOW_FACTOR,
  BALL_SLOW_DURATION,
} from '../config.js';

/** Enum-like object for powerup types. */
export const PowerupType = Object.freeze({
  WIDEN: 'widen',
  MULTIBALL: 'multiball',
  SLOW: 'slow',
});

export class Powerup {
  /**
   * @param {number} x    - center x
   * @param {number} y    - center y
   * @param {string} type - one of PowerupType values
   */
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.width = POWERUP_WIDTH;
    this.height = POWERUP_HEIGHT;
    this.type = type;
    this.speed = POWERUP_FALL_SPEED;
    this.color = POWERUP_COLORS[type];
    this.active = true;
  }

  update() {
    this.y += this.speed;
  }

  get left()   { return this.x - this.width / 2; }
  get right()  { return this.x + this.width / 2; }
  get top()    { return this.y - this.height / 2; }
  get bottom() { return this.y + this.height / 2; }
}

// ── Pure helpers ────────────────────────────────────────

/**
 * Maybe create a powerup at the given brick center position.
 * Probability is POWERUP_DROP_CHANCE.
 *
 * @returns {Powerup|null}
 */
export function maybeDropPowerup(brickCX, brickCY) {
  if (Math.random() > POWERUP_DROP_CHANCE) return null;
  const type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
  return new Powerup(brickCX, brickCY, type);
}

/**
 * Check if a powerup collides with the paddle.
 *
 * @returns {boolean}
 */
export function powerupHitsPaddle(powerup, paddle) {
  return (
    powerup.right > paddle.left &&
    powerup.left < paddle.right &&
    powerup.bottom > paddle.top &&
    powerup.top < paddle.bottom
  );
}

/**
 * Check if a powerup has fallen off screen.
 * @returns {boolean}
 */
export function powerupOffScreen(powerup, canvasHeight) {
  return powerup.top > canvasHeight;
}

/**
 * Apply a powerup effect.
 *
 * @param {string} type         - powerup type
 * @param {object} context      - { paddle, balls, callbacks }
 *   paddle: Paddle instance
 *   balls: Ball[] array (will be mutated for multiball)
 *   callbacks: { onWiden, onSlow, onMultiball } called with relevant args
 */
export function applyPowerup(type, context) {
  const { paddle, balls, callbacks } = context;

  switch (type) {
    case PowerupType.WIDEN: {
      paddle.width = paddle.baseWidth * PADDLE_WIDEN_FACTOR;
      if (callbacks.onWiden) callbacks.onWiden(PADDLE_WIDEN_DURATION);
      break;
    }
    case PowerupType.MULTIBALL: {
      const newBalls = [];
      for (const ball of balls) {
        if (!ball.active) continue;
        // Clone ball with angled velocities
        const clone1 = ball.clone();
        const clone2 = ball.clone();
        const angle = Math.PI / 6; // 30 degrees
        const speed = ball.speed;

        // Rotate velocity by +angle
        clone1.vx = ball.vx * Math.cos(angle) - ball.vy * Math.sin(angle);
        clone1.vy = ball.vx * Math.sin(angle) + ball.vy * Math.cos(angle);

        // Rotate velocity by -angle
        clone2.vx = ball.vx * Math.cos(-angle) - ball.vy * Math.sin(-angle);
        clone2.vy = ball.vx * Math.sin(-angle) + ball.vy * Math.cos(-angle);

        newBalls.push(clone1, clone2);
      }
      balls.push(...newBalls);
      if (callbacks.onMultiball) callbacks.onMultiball(newBalls);
      break;
    }
    case PowerupType.SLOW: {
      for (const ball of balls) {
        if (ball.active) {
          ball.setSpeed(ball.speed * BALL_SLOW_FACTOR);
        }
      }
      if (callbacks.onSlow) callbacks.onSlow(BALL_SLOW_DURATION);
      break;
    }
  }
}

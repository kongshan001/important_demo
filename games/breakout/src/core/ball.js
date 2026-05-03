/**
 * ball.js - Ball entity
 *
 * Pure position + velocity container.  All physics (reflection,
 * boundary checks) are in collision.js so they stay testable.
 */

import { BALL_RADIUS, BALL_COLOR } from '../config.js';

export class Ball {
  /**
   * @param {number} x  - center x
   * @param {number} y  - center y
   * @param {number} vx - velocity x (px / frame)
   * @param {number} vy - velocity y (px / frame)
   */
  constructor(x, y, vx = 0, vy = 0) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = BALL_RADIUS;
    this.color = BALL_COLOR;
    this.active = true;     // false when fallen off screen
  }

  /** Move one step. */
  update() {
    this.x += this.vx;
    this.y += this.vy;
  }

  /** Speed magnitude. */
  get speed() {
    return Math.sqrt(this.vx * this.vx + this.vy * this.vy);
  }

  /**
   * Set velocity to desired speed while keeping current direction.
   * If current velocity is zero, defaults to straight down.
   */
  setSpeed(target) {
    const s = this.speed;
    if (s === 0) {
      this.vx = 0;
      this.vy = target;
      return;
    }
    const scale = target / s;
    this.vx *= scale;
    this.vy *= scale;
  }

  /** Create a deep clone. */
  clone() {
    return new Ball(this.x, this.y, this.vx, this.vy);
  }
}

// ── Pure helpers (no DOM, easy to test) ─────────────────

/**
 * Create a ball positioned just above the paddle, moving upward.
 */
export function createBallAbovePaddle(paddleX, paddleY, paddleHeight, speed) {
  const x = paddleX;
  const y = paddleY - paddleHeight / 2 - BALL_RADIUS - 2;
  // slight random angle between -30deg and +30deg
  const angle = (Math.random() - 0.5) * (Math.PI / 3);
  return new Ball(x, y, Math.sin(angle) * speed, -Math.cos(angle) * speed);
}

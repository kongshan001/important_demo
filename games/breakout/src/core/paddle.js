/**
 * paddle.js - Paddle entity
 *
 * The paddle is axis-aligned, controlled by keyboard delta or
 * absolute mouse/touch position.
 */

import {
  PADDLE_HEIGHT,
  PADDLE_Y_OFFSET,
  PADDLE_SPEED,
  PADDLE_COLOR,
  CANVAS_WIDTH,
} from '../config.js';

export class Paddle {
  /**
   * @param {number} x       - center x
   * @param {number} y        - center y
   * @param {number} width    - current width
   * @param {number} baseWidth - default width (for reset)
   */
  constructor(x, y, width) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.baseWidth = width;
    this.height = PADDLE_HEIGHT;
    this.color = PADDLE_COLOR;
    this.speed = PADDLE_SPEED;
  }

  /** Factory that places the paddle at the bottom-center of the canvas. */
  static create(canvasWidth, canvasHeight, paddleWidth) {
    const x = canvasWidth / 2;
    const y = canvasHeight - PADDLE_Y_OFFSET;
    return new Paddle(x, y, paddleWidth);
  }

  /** Move by a delta amount, clamped to canvas edges. */
  moveBy(dx, canvasWidth) {
    this.x = clampPaddleX(this.x + dx, this.width, canvasWidth);
  }

  /** Set absolute center-x, clamped to canvas edges. */
  moveTo(targetX, canvasWidth) {
    this.x = clampPaddleX(targetX, this.width, canvasWidth);
  }

  /** Restore to base width (after power-up expires). */
  resetWidth() {
    this.width = this.baseWidth;
  }

  get left() { return this.x - this.width / 2; }
  get right() { return this.x + this.width / 2; }
  get top() { return this.y - this.height / 2; }
  get bottom() { return this.y + this.height / 2; }
}

// ── Pure helpers ────────────────────────────────────────

/**
 * Clamp paddle center so it never leaves the canvas.
 * @returns {number} clamped x
 */
export function clampPaddleX(x, width, canvasWidth) {
  const half = width / 2;
  if (x - half < 0) return half;
  if (x + half > canvasWidth) return canvasWidth - half;
  return x;
}

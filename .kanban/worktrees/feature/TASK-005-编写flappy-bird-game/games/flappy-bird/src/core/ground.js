/**
 * Ground Class
 * Handles the scrolling ground at the bottom of the canvas.
 */
import { CANVAS_WIDTH, CANVAS_HEIGHT, GROUND_HEIGHT, GROUND_SCROLL_SPEED } from '../config.js';

export class Ground {
  /**
   * Initialize ground at the bottom of the canvas.
   */
  constructor() {
    this.y = CANVAS_HEIGHT - GROUND_HEIGHT;
    this.height = GROUND_HEIGHT;
    this.scrollOffset = 0;
  }

  /**
   * Reset ground scroll offset.
   */
  reset() {
    this.scrollOffset = 0;
  }

  /**
   * Update ground scroll position.
   * @param {number} dt - Delta time in seconds
   * @param {number} speed - Current scroll speed (defaults to GROUND_SCROLL_SPEED)
   */
  update(dt, speed = GROUND_SCROLL_SPEED) {
    this.scrollOffset = (this.scrollOffset + speed * dt) % 24;
  }

  /**
   * Get the bounding box for collision detection.
   * @returns {{ x: number, y: number, width: number, height: number }}
   */
  getBoundingBox() {
    return {
      x: 0,
      y: this.y,
      width: CANVAS_WIDTH, // wide enough for full canvas
      height: this.height
    };
  }
}

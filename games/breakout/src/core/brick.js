/**
 * brick.js - Brick entity + layout generation
 *
 * Bricks are axis-aligned rectangles.  Each brick has a durability
 * counter; when it reaches 0 the brick is considered destroyed.
 */

import {
  BRICK_WIDTH,
  BRICK_HEIGHT,
  BRICK_PADDING,
  BRICK_OFFSET_TOP,
  BRICK_OFFSET_LEFT,
  BRICK_COLORS,
  BRICK_SCORES,
} from '../config.js';

export class Brick {
  /**
   * @param {number} x         - left edge
   * @param {number} y         - top edge
   * @param {number} width
   * @param {number} height
   * @param {number} durability - hits required to destroy (1-3)
   */
  constructor(x, y, width, height, durability) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.durability = durability;
    this._initialDurability = durability;
    this.alive = true;
  }

  /** Hit the brick.  Returns true if the brick was destroyed this hit. */
  hit() {
    if (!this.alive) return false;
    this.durability--;
    if (this.durability <= 0) {
      this.alive = false;
      return true;
    }
    return false;
  }

  /** Color based on current durability (1-based index into BRICK_COLORS). */
  get color() {
    const idx = Math.max(0, Math.min(this.durability - 1, BRICK_COLORS.length - 1));
    return BRICK_COLORS[idx];
  }

  /** Score value based on *original* durability (passed at creation). */
  get score() {
    const idx = Math.max(0, Math.min(this._initialDurability - 1, BRICK_SCORES.length - 1));
    return BRICK_SCORES[idx];
  }

  get right() { return this.x + this.width; }
  get bottom() { return this.y + this.height; }
}

// ── Pure helpers ────────────────────────────────────────

/**
 * Generate a flat array of Brick instances from a 2-D grid definition.
 *
 * @param {number[][]} grid - rows of durability values (0 = empty)
 * @returns {Brick[]}
 */
export function generateBricks(grid) {
  const bricks = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      const durability = grid[r][c];
      if (durability <= 0) continue;
      const x = BRICK_OFFSET_LEFT + c * (BRICK_WIDTH + BRICK_PADDING);
      const y = BRICK_OFFSET_TOP + r * (BRICK_HEIGHT + BRICK_PADDING);
      bricks.push(new Brick(x, y, BRICK_WIDTH, BRICK_HEIGHT, durability));
    }
  }
  return bricks;
}

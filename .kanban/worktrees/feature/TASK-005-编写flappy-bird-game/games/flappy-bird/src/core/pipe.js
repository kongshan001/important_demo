/**
 * Pipe and PipeManager Classes
 * Pipe represents a single pipe pair (top + bottom).
 * PipeManager handles generation, scrolling, recycling, and scoring.
 */
import {
  CANVAS_HEIGHT, CANVAS_WIDTH,
  PIPE_WIDTH, PIPE_GAP, PIPE_SPACING, PIPE_SPEED,
  PIPE_MIN_Y, PIPE_MAX_Y_OFFSET,
  GROUND_HEIGHT,
  getScrollSpeed, getGapSize
} from '../config.js';

export class Pipe {
  /**
   * @param {number} x - Horizontal position of the pipe pair
   * @param {number} gapCenter - Y coordinate of the center of the gap
   * @param {number} gapSize - Vertical size of the gap
   */
  constructor(x, gapCenter, gapSize) {
    this.x = x;
    this.width = PIPE_WIDTH;
    this.gapCenter = gapCenter;
    this.gapSize = gapSize;
    this.scored = false;
  }

  /**
   * Update pipe position (scroll left).
   * @param {number} dt - Delta time in seconds
   * @param {number} speed - Scroll speed in pixels per second
   */
  update(dt, speed) {
    this.x -= speed * dt;
  }

  /**
   * Check if this pipe pair is fully off-screen to the left.
   * @returns {boolean}
   */
  isOffScreen() {
    return this.x + this.width < 0;
  }

  /**
   * Get the bounding box for the top pipe.
   * @returns {{ x: number, y: number, width: number, height: number }}
   */
  getTopPipeBox() {
    return {
      x: this.x,
      y: 0,
      width: this.width,
      height: this.gapCenter - this.gapSize / 2
    };
  }

  /**
   * Get the bounding box for the bottom pipe.
   * @returns {{ x: number, y: number, width: number, height: number }}
   */
  getBottomPipeBox() {
    const topOfBottom = this.gapCenter + this.gapSize / 2;
    return {
      x: this.x,
      y: topOfBottom,
      width: this.width,
      height: CANVAS_HEIGHT - topOfBottom
    };
  }

  /**
   * Get both pipe boxes as a collision-friendly object.
   * @returns {{ topPipe: object, bottomPipe: object }}
   */
  getPipeBoxes() {
    return {
      topPipe: this.getTopPipeBox(),
      bottomPipe: this.getBottomPipeBox()
    };
  }
}

export class PipeManager {
  /**
   * @param {number} [score] - Current game score for difficulty scaling
   */
  constructor() {
    this.pipes = [];
    this.score = 0;
    this._lastPipeX = CANVAS_WIDTH + PIPE_SPACING;
  }

  /**
   * Reset the pipe manager to initial state.
   */
  reset() {
    this.pipes = [];
    this.score = 0;
    this._lastPipeX = CANVAS_WIDTH + PIPE_SPACING;
  }

  /**
   * Update all pipes: scroll, generate new ones, recycle off-screen.
   * @param {number} dt - Delta time in seconds
   * @param {number} currentScore - Current score for difficulty
   * @returns {number} Number of new pipes passed this frame (for scoring)
   */
  update(dt, currentScore) {
    const speed = getScrollSpeed(currentScore);
    const gapSize = getGapSize(currentScore);

    // Scroll existing pipes
    for (const pipe of this.pipes) {
      pipe.update(dt, speed);
    }

    // Remove off-screen pipes
    this.pipes = this.pipes.filter(p => !p.isOffScreen());

    // Generate new pipes
    const rightmostX = this._getRightmostPipeX();
    if (rightmostX < CANVAS_WIDTH - PIPE_SPACING + PIPE_WIDTH) {
      this._spawnPipe(CANVAS_WIDTH, gapSize);
    }
  }

  /**
   * Check if a bird has passed through any pipe.
   * Returns the count of newly passed pipes.
   * @param {{ x: number }} bird - Bird with x position
   * @returns {number} Number of newly scored pipes
   */
  checkScore(bird) {
    let scored = 0;
    for (const pipe of this.pipes) {
      if (!pipe.scored && bird.x > pipe.x + pipe.width) {
        pipe.scored = true;
        scored++;
      }
    }
    return scored;
  }

  /**
   * Generate a random gap center position within valid bounds.
   * @param {number} gapSize - Current gap size
   * @returns {number} Y coordinate for gap center
   * @private
   */
  _randomGapCenter(gapSize) {
    const minY = PIPE_MIN_Y + gapSize / 2;
    const maxY = CANVAS_HEIGHT - GROUND_HEIGHT - gapSize / 2 - 20;
    const center = CANVAS_HEIGHT / 2;
    const range = Math.min(PIPE_MAX_Y_OFFSET, (maxY - minY) / 2);
    return center + (Math.random() * 2 - 1) * range;
  }

  /**
   * Spawn a new pipe at the given x position.
   * @param {number} x - X position for the new pipe
   * @param {number} gapSize - Gap size for this pipe
   * @private
   */
  _spawnPipe(x, gapSize) {
    const gapCenter = this._randomGapCenter(gapSize);
    const pipe = new Pipe(x, gapCenter, gapSize);
    this.pipes.push(pipe);
    this._lastPipeX = x;
  }

  /**
   * Get the X position of the rightmost pipe.
   * @returns {number}
   * @private
   */
  _getRightmostPipeX() {
    if (this.pipes.length === 0) {
      return -Infinity;
    }
    return Math.max(...this.pipes.map(p => p.x));
  }
}

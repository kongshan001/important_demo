/**
 * Bird Class
 * Manages bird position, velocity, rotation, and physics updates.
 */
import { applyGravity, clampVelocity, applyJump } from '../physics/gravity.js';
import {
  BIRD_X, BIRD_WIDTH, BIRD_HEIGHT,
  GRAVITY, JUMP_FORCE, MAX_FALL_SPEED, BIRD_ROTATION_SPEED
} from '../config.js';

export class Bird {
  /**
   * @param {number} [x] - Horizontal position (default: BIRD_X)
   * @param {number} [y] - Vertical starting position
   */
  constructor(x = BIRD_X, y = 0) {
    this.x = x;
    this.y = y;
    this.width = BIRD_WIDTH;
    this.height = BIRD_HEIGHT;
    this.velocityY = 0;
    this.rotation = 0; // rotation angle in radians
  }

  /**
   * Reset bird to initial state at a given Y position.
   * @param {number} y - Starting Y position
   */
  reset(y) {
    this.y = y;
    this.velocityY = 0;
    this.rotation = 0;
  }

  /**
   * Update bird physics for one frame.
   * Applies gravity, clamps velocity, updates position and rotation.
   * @param {number} dt - Delta time in seconds
   */
  update(dt) {
    // Apply gravity
    const gravityResult = applyGravity(
      { velocityY: this.velocityY, y: this.y },
      dt,
      { gravity: GRAVITY }
    );
    // Clamp fall speed
    this.velocityY = clampVelocity(gravityResult.velocityY, MAX_FALL_SPEED);
    this.y = gravityResult.y;

    // Update rotation based on velocity
    this._updateRotation(dt);
  }

  /**
   * Apply a jump impulse to the bird.
   */
  jump() {
    const result = applyJump({ velocityY: this.velocityY }, JUMP_FORCE);
    this.velocityY = result.velocityY;
  }

  /**
   * Get the axis-aligned bounding box for collision detection.
   * @returns {{ x: number, y: number, width: number, height: number }}
   */
  getBoundingBox() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height
    };
  }

  /**
   * Update bird rotation angle to match velocity direction.
   * Positive velocity (falling) -> tilt down, negative (rising) -> tilt up.
   * @param {number} dt - Delta time in seconds
   * @private
   */
  _updateRotation(dt) {
    // Target rotation based on velocity
    const targetRotation = Math.min(
      Math.max(this.velocityY / MAX_FALL_SPEED, -1) * (Math.PI / 4),
      Math.PI / 2
    );

    // Smoothly interpolate towards target rotation
    if (this.rotation < targetRotation) {
      this.rotation = Math.min(
        this.rotation + BIRD_ROTATION_SPEED * dt,
        targetRotation
      );
    } else {
      this.rotation = Math.max(
        this.rotation - BIRD_ROTATION_SPEED * dt,
        targetRotation
      );
    }
  }
}

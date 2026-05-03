/**
 * @fileoverview Flipper (paddle) entity.
 * Manages flipper rotation, input state, and collision with balls.
 */

import {
  FLIPPER_LENGTH, FLIPPER_WIDTH, FLIPPER_REST_ANGLE, FLIPPER_ACTIVE_ANGLE,
  FLIPPER_ANGULAR_VELOCITY, FLIPPER_RESTITUTION, FLIPPER_LEFT_COLOR, FLIPPER_RIGHT_COLOR,
  NEON_GLOW_INTENSITY,
} from '../config.js';

import { vec2, vecSub, vecAdd, vecScale, vecRotate, vecNormalize, vecDot, vecLength } from './physics.js';
import { circleVsSegment, computeFlipperBounce } from './collision.js';

/**
 * Create a flipper entity.
 * @param {object} options
 * @param {number} options.pivotX - Pivot point X
 * @param {number} options.pivotY - Pivot point Y
 * @param {'left'|'right'} options.side - Which side
 * @param {number} [options.length]
 * @param {number} [options.width]
 * @param {number} [options.restAngle]
 * @param {number} [options.activeAngle]
 * @param {number} [options.angularVelocity]
 * @param {number} [options.restitution]
 * @param {string} [options.color]
 * @returns {object} Flipper entity
 */
export function createFlipper(options = {}) {
  const pivotX = options.pivotX || 0;
  const pivotY = options.pivotY || 0;
  const side = options.side || 'left';
  const length = options.length || FLIPPER_LENGTH;
  const width = options.width || FLIPPER_WIDTH;
  const restAngle = options.restAngle !== undefined ? options.restAngle : FLIPPER_REST_ANGLE;
  const activeAngle = options.activeAngle !== undefined ? options.activeAngle : FLIPPER_ACTIVE_ANGLE;
  const angularVelocity = options.angularVelocity || FLIPPER_ANGULAR_VELOCITY;
  const restitution = options.restitution !== undefined ? options.restitution : FLIPPER_RESTITUTION;
  const color = options.color || (side === 'left' ? FLIPPER_LEFT_COLOR : FLIPPER_RIGHT_COLOR);

  // For right flippers, mirror the angles
  const direction = side === 'left' ? 1 : -1;

  let currentAngle = restAngle * direction;
  let targetAngle = currentAngle;
  let isActive = false;
  let lastAngularVelocity = 0;

  return {
    type: 'flipper',
    side,
    pivotX,
    pivotY,
    length,
    width,
    color,
    direction,

    /**
     * Activate the flipper (pressing the key).
     */
    activate() {
      isActive = true;
      targetAngle = activeAngle * direction;
    },

    /**
     * Deactivate the flipper (releasing the key).
     */
    deactivate() {
      isActive = false;
      targetAngle = restAngle * direction;
    },

    /**
     * Check if flipper is currently active.
     * @returns {boolean}
     */
    getIsActive() {
      return isActive;
    },

    /**
     * Get the current angle.
     * @returns {number}
     */
    getAngle() {
      return currentAngle;
    },

    /**
     * Get the tip position of the flipper.
     * @returns {{ x: number, y: number }}
     */
    getTipPosition() {
      const tip = vec2(length, 0);
      const rotated = vecRotate(tip, currentAngle);
      return vecAdd(vec2(pivotX, pivotY), rotated);
    },

    /**
     * Get flipper endpoints (pivot and tip).
     * @returns {{ pivot: { x: number, y: number }, tip: { x: number, y: number } }}
     */
    getEndpoints() {
      return {
        pivot: vec2(pivotX, pivotY),
        tip: this.getTipPosition(),
      };
    },

    /**
     * Update flipper angle towards target.
     * @param {number} dt - Delta time in seconds
     */
    update(dt) {
      const prevAngle = currentAngle;
      const diff = targetAngle - currentAngle;

      if (Math.abs(diff) < 0.01) {
        currentAngle = targetAngle;
        lastAngularVelocity = 0;
        return;
      }

      const step = angularVelocity * dt;
      if (Math.abs(diff) <= step) {
        currentAngle = targetAngle;
      } else {
        currentAngle += Math.sign(diff) * step;
      }
      lastAngularVelocity = (currentAngle - prevAngle) / dt;
    },

    /**
     * Get current angular velocity.
     * @returns {number}
     */
    getAngularVelocity() {
      return lastAngularVelocity;
    },

    /**
     * Check collision with a ball.
     * Models the flipper as a thick line segment.
     * @param {{ x: number, y: number, radius: number, vx: number, vy: number }} ball
     * @returns {{ colliding: boolean, normal: { x: number, y: number }, depth: number, contactPoint: { x: number, y: number } }}
     */
    checkCollision(ball) {
      const { pivot, tip } = this.getEndpoints();
      // Check against the flipper segment with expanded radius (ball radius + half flipper width)
      const effectiveRadius = ball.radius + width / 2;
      const result = circleVsSegment(
        { x: ball.x, y: ball.y }, effectiveRadius,
        pivot, tip
      );

      if (!result.colliding) {
        return { colliding: false, normal: vec2(0, 0), depth: 0, contactPoint: vec2(0, 0) };
      }

      // Find closest point on segment for contact point
      const seg = vecSub(tip, pivot);
      const segLenSq = vecDot(seg, seg);
      let contactPoint;
      if (segLenSq === 0) {
        contactPoint = vec2(pivot.x, pivot.y);
      } else {
        const t = Math.max(0, Math.min(1, vecDot(vecSub(vec2(ball.x, ball.y), pivot), seg) / segLenSq));
        contactPoint = vecAdd(pivot, vecScale(seg, t));
      }

      return {
        colliding: true,
        normal: result.normal,
        depth: Math.max(0, result.depth - width / 2),
        contactPoint,
      };
    },

    /**
     * Compute bounce response for ball hitting flipper.
     * @param {{ x: number, y: number }} ballVel - Ball velocity
     * @param {{ x: number, y: number }} normal - Collision normal
     * @param {{ x: number, y: number }} contactPoint - Contact point
     * @returns {{ x: number, y: number }}
     */
    computeBounce(ballVel, normal, contactPoint) {
      return computeFlipperBounce(
        ballVel, normal, 0.5,
        contactPoint,
        vec2(pivotX, pivotY),
        lastAngularVelocity,
        restitution
      );
    },

    /**
     * Reset flipper to rest state.
     */
    reset() {
      currentAngle = restAngle * direction;
      targetAngle = currentAngle;
      isActive = false;
      lastAngularVelocity = 0;
    },

    /**
     * Get snapshot for rendering.
     * @returns {object}
     */
    getSnapshot() {
      return {
        type: 'flipper',
        side,
        pivotX,
        pivotY,
        angle: currentAngle,
        length,
        width,
        color,
        isActive,
      };
    },
  };
}

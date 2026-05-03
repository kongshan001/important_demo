/**
 * @fileoverview Plunger entity.
 * Manages charge-up and launch mechanics.
 */

import {
  PLUNGER_LANE_X, PLUNGER_LANE_WIDTH, PLUNGER_START_Y,
  PLUNGER_MAX_CHARGE_TIME, PLUNGER_MIN_LAUNCH_SPEED, PLUNGER_MAX_LAUNCH_SPEED,
  PLUNGER_VISUAL_WIDTH, PLUNGER_VISUAL_HEIGHT,
  CANVAS_HEIGHT, PLUNGER_COLOR, PLUNGER_CHARGE_COLOR,
} from '../config.js';

/**
 * Create a plunger entity.
 * @param {object} options
 * @param {number} [options.laneX]
 * @param {number} [options.laneWidth]
 * @param {number} [options.startY]
 * @param {number} [options.maxChargeTime]
 * @param {number} [options.minLaunchSpeed]
 * @param {number} [options.maxLaunchSpeed]
 * @returns {object} Plunger entity
 */
export function createPlunger(options = {}) {
  const laneX = options.laneX || PLUNGER_LANE_X;
  const laneWidth = options.laneWidth || PLUNGER_LANE_WIDTH;
  const startY = options.startY || PLUNGER_START_Y;
  const maxChargeTime = options.maxChargeTime || PLUNGER_MAX_CHARGE_TIME;
  const minLaunchSpeed = options.minLaunchSpeed || PLUNGER_MIN_LAUNCH_SPEED;
  const maxLaunchSpeed = options.maxLaunchSpeed || PLUNGER_MAX_LAUNCH_SPEED;

  let charging = false;
  let chargeTime = 0;
  let restingY = CANVAS_HEIGHT - 30; // Default rest position

  return {
    type: 'plunger',

    /**
     * Get the center X of the plunger lane.
     * @returns {number}
     */
    getCenterX() {
      return laneX + laneWidth / 2;
    },

    /**
     * Get the starting Y for a new ball (in plunger lane).
     * @returns {number}
     */
    getBallStartY() {
      return CANVAS_HEIGHT - 50;
    },

    /**
     * Get the resting Y position.
     * @returns {number}
     */
    getRestingY() {
      return restingY;
    },

    /**
     * Start charging the plunger.
     */
    startCharge() {
      charging = true;
      chargeTime = 0;
    },

    /**
     * Release the plunger and get launch speed.
     * @returns {number} Launch speed in pixels per second (negative = upward)
     */
    release() {
      const chargeRatio = Math.min(chargeTime / maxChargeTime, 1);
      const speed = minLaunchSpeed + (maxLaunchSpeed - minLaunchSpeed) * chargeRatio;
      charging = false;
      chargeTime = 0;
      return -speed; // Negative because up is negative Y
    },

    /**
     * Check if the plunger is currently charging.
     * @returns {boolean}
     */
    isCharging() {
      return charging;
    },

    /**
     * Get current charge ratio (0 to 1).
     * @returns {number}
     */
    getChargeRatio() {
      return Math.min(chargeTime / maxChargeTime, 1);
    },

    /**
     * Update plunger state.
     * @param {number} dt - Delta time in seconds
     */
    update(dt) {
      if (charging) {
        chargeTime += dt;
        if (chargeTime > maxChargeTime) {
          chargeTime = maxChargeTime;
        }
      }
    },

    /**
     * Reset plunger to initial state.
     */
    reset() {
      charging = false;
      chargeTime = 0;
    },

    /**
     * Get snapshot for rendering.
     * @returns {object}
     */
    getSnapshot() {
      return {
        type: 'plunger',
        laneX,
        laneWidth,
        startY,
        charging,
        chargeRatio: this.getChargeRatio(),
        centerX: this.getCenterX(),
        ballStartY: this.getBallStartY(),
        visualWidth: PLUNGER_VISUAL_WIDTH,
        visualHeight: PLUNGER_VISUAL_HEIGHT,
        color: PLUNGER_COLOR,
        chargeColor: PLUNGER_CHARGE_COLOR,
      };
    },
  };
}

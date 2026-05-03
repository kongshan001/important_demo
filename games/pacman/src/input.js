/**
 * @fileoverview Input manager for Pac-Man.
 * Maps keyboard events to ACTION constants.
 * Uses a consume-actions pattern to clear the queue after processing.
 */

import { ACTION, INPUT } from './config.js';

/** Keyboard key to action mapping */
const KEY_MAP = {
  ArrowUp: ACTION.MOVE_UP,
  ArrowDown: ACTION.MOVE_DOWN,
  ArrowLeft: ACTION.MOVE_LEFT,
  ArrowRight: ACTION.MOVE_RIGHT,
  w: ACTION.MOVE_UP,
  W: ACTION.MOVE_UP,
  s: ACTION.MOVE_DOWN,
  S: ACTION.MOVE_DOWN,
  a: ACTION.MOVE_LEFT,
  A: ACTION.MOVE_LEFT,
  d: ACTION.MOVE_RIGHT,
  D: ACTION.MOVE_RIGHT,
  p: ACTION.PAUSE,
  P: ACTION.PAUSE,
  r: ACTION.RESET,
  R: ACTION.RESET,
  Enter: ACTION.CONFIRM,
};

/**
 * Create an input manager.
 *
 * @returns {{ init, destroy, consumeActions, bindTouch }}
 */
export function createInputManager() {
  let actionQueue = [];
  let keydownHandler = null;

  /**
   * Initialize keyboard event listeners.
   */
  function init() {
    keydownHandler = (e) => {
      const action = KEY_MAP[e.key];
      if (action) {
        e.preventDefault();
        actionQueue.push(action);
      }
    };
    document.addEventListener('keydown', keydownHandler);
  }

  /**
   * Remove keyboard event listeners.
   */
  function destroy() {
    if (keydownHandler) {
      document.removeEventListener('keydown', keydownHandler);
      keydownHandler = null;
    }
  }

  /**
   * Consume and return all queued actions, then clear the queue.
   * @returns {string[]} Array of ACTION constants.
   */
  function consumeActions() {
    const actions = actionQueue.slice();
    actionQueue = [];
    return actions;
  }

  /**
   * Bind touch controls to a canvas element.
   * Supports swipe gestures for direction and tap for confirm.
   * @param {HTMLCanvasElement} canvas
   */
  function bindTouch(canvas) {
    let touchStartX = 0;
    let touchStartY = 0;

    canvas.addEventListener('touchstart', (e) => {
      const touch = e.touches[0];
      touchStartX = touch.clientX;
      touchStartY = touch.clientY;
      e.preventDefault();
    }, { passive: false });

    canvas.addEventListener('touchend', (e) => {
      const touch = e.changedTouches[0];
      const dx = touch.clientX - touchStartX;
      const dy = touch.clientY - touchStartY;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      const minSwipe = INPUT.TOUCH_MIN_SWIPE;
      if (absDx < minSwipe && absDy < minSwipe) {
        actionQueue.push(ACTION.CONFIRM);
      } else if (absDx > absDy) {
        actionQueue.push(dx > 0 ? ACTION.MOVE_RIGHT : ACTION.MOVE_LEFT);
      } else {
        actionQueue.push(dy > 0 ? ACTION.MOVE_DOWN : ACTION.MOVE_UP);
      }
      e.preventDefault();
    }, { passive: false });
  }

  return {
    init,
    destroy,
    consumeActions,
    bindTouch,
  };
}

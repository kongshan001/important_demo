'use strict';

/**
 * Input handling module for 2048 game.
 * Provides keyboard, touch swipe, virtual button, and overlay input handling.
 * All input is forwarded via callback functions; this module holds no game state.
 * @module input
 */

import { Direction } from './config.js';

/** Minimum swipe distance in pixels to register a direction */
const SWIPE_THRESHOLD = 30;

/**
 * Map keyboard events to direction callbacks.
 * @param {Object} handlers - Callback handlers.
 * @param {Function} [handlers.onDirection] - Called with a Direction string.
 * @param {Function} [handlers.onSpace] - Called on Space key.
 * @param {Function} [handlers.onEscape] - Called on Escape key.
 * @param {Function} [handlers.onUndo] - Called on Ctrl+Z / Cmd+Z.
 * @returns {Function} Cleanup function to remove the event listener.
 */
export function initKeyboardInput(handlers) {
  function handleKeydown(e) {
    const key = e.key;

    // Direction keys
    const directionMap = {
      ArrowUp: Direction.UP,
      ArrowDown: Direction.DOWN,
      ArrowLeft: Direction.LEFT,
      ArrowRight: Direction.RIGHT,
      w: Direction.UP,
      W: Direction.UP,
      s: Direction.DOWN,
      S: Direction.DOWN,
      a: Direction.LEFT,
      A: Direction.LEFT,
      d: Direction.RIGHT,
      D: Direction.RIGHT,
    };

    if (directionMap[key]) {
      e.preventDefault();
      if (handlers.onDirection) handlers.onDirection(directionMap[key]);
      return;
    }

    // Undo: Ctrl+Z or Cmd+Z
    if (key === 'z' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      if (handlers.onUndo) handlers.onUndo();
      return;
    }

    // Space
    if (key === ' ') {
      e.preventDefault();
      if (handlers.onSpace) handlers.onSpace();
      return;
    }

    // Escape
    if (key === 'Escape') {
      e.preventDefault();
      if (handlers.onEscape) handlers.onEscape();
      return;
    }
  }

  document.addEventListener('keydown', handleKeydown);
  return () => document.removeEventListener('keydown', handleKeydown);
}

/**
 * Initialize touch swipe detection on a container element.
 * @param {HTMLElement} element - The element to listen for touch events on.
 * @param {Object} handlers - Callback handlers.
 * @param {Function} [handlers.onDirection] - Called with a Direction string.
 * @returns {Function} Cleanup function to remove event listeners.
 */
export function initTouchSwipe(element, handlers) {
  let startX = 0;
  let startY = 0;

  function handleTouchStart(e) {
    const touch = e.touches[0];
    startX = touch.clientX;
    startY = touch.clientY;
  }

  function handleTouchEnd(e) {
    const touch = e.changedTouches[0];
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;

    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    if (Math.max(absDx, absDy) < SWIPE_THRESHOLD) return;

    let direction;
    if (absDx > absDy) {
      direction = dx > 0 ? Direction.RIGHT : Direction.LEFT;
    } else {
      direction = dy > 0 ? Direction.DOWN : Direction.UP;
    }

    e.preventDefault();
    if (handlers.onDirection) handlers.onDirection(direction);
  }

  element.addEventListener('touchstart', handleTouchStart, { passive: true });
  element.addEventListener('touchend', handleTouchEnd, { passive: false });

  return () => {
    element.removeEventListener('touchstart', handleTouchStart);
    element.removeEventListener('touchend', handleTouchEnd);
  };
}

/**
 * Bind click/touch events to virtual direction buttons.
 * @param {Object} buttonElements - Map of direction to button elements.
 * @param {HTMLElement} buttonElements.up - Up button.
 * @param {HTMLElement} buttonElements.down - Down button.
 * @param {HTMLElement} buttonElements.left - Left button.
 * @param {HTMLElement} buttonElements.right - Right button.
 * @param {Object} handlers - Callback handlers.
 * @param {Function} [handlers.onDirection] - Called with a Direction string.
 * @returns {Function} Cleanup function to remove event listeners.
 */
export function initVirtualButtons(buttonElements, handlers) {
  const mapping = [
    { el: buttonElements.up, dir: Direction.UP },
    { el: buttonElements.down, dir: Direction.DOWN },
    { el: buttonElements.left, dir: Direction.LEFT },
    { el: buttonElements.right, dir: Direction.RIGHT },
  ];

  const cleanups = mapping.map(({ el, dir }) => {
    function handleClick(e) {
      e.preventDefault();
      if (handlers.onDirection) handlers.onDirection(dir);
    }
    el.addEventListener('touchstart', handleClick, { passive: false });
    el.addEventListener('click', handleClick);
    return () => {
      el.removeEventListener('touchstart', handleClick);
      el.removeEventListener('click', handleClick);
    };
  });

  return () => cleanups.forEach(fn => fn());
}

/**
 * Bind click events on overlay elements.
 * @param {HTMLElement} overlayBtn - The overlay action button.
 * @param {Object} handlers - Callback handlers.
 * @param {Function} [handlers.onOverlayAction] - Called when overlay button is clicked.
 * @returns {Function} Cleanup function.
 */
export function initOverlayInput(overlayBtn, handlers) {
  function handleClick(e) {
    e.preventDefault();
    if (handlers.onOverlayAction) handlers.onOverlayAction();
  }

  overlayBtn.addEventListener('click', handleClick);
  return () => overlayBtn.removeEventListener('click', handleClick);
}

/**
 * Input Handling Module
 *
 * Sets up keyboard and touch event listeners.
 * Communicates with game logic through callback functions (no direct state coupling).
 *
 * @module input
 */

'use strict';

/**
 * Initialize keyboard input for direction control and space bar action.
 *
 * @param {{
 *   onDirection: (dirName: string) => void,
 *   onSpace: () => void
 * }} handlers - Callback functions for input events.
 */
export function initKeyboardInput(handlers) {
  document.addEventListener('keydown', (e) => {
    const key = e.key;

    switch (key) {
      case 'ArrowUp':
      case 'w':
      case 'W':
        e.preventDefault();
        handlers.onDirection('UP');
        break;
      case 'ArrowDown':
      case 's':
      case 'S':
        e.preventDefault();
        handlers.onDirection('DOWN');
        break;
      case 'ArrowLeft':
      case 'a':
      case 'A':
        e.preventDefault();
        handlers.onDirection('LEFT');
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        e.preventDefault();
        handlers.onDirection('RIGHT');
        break;
      case ' ':
        e.preventDefault();
        handlers.onSpace();
        break;
    }
  });
}

/**
 * Initialize touch / click listeners for virtual direction buttons.
 *
 * @param {{
 *   onDirection: (dirName: string) => void
 * }} handlers - Callback for direction input.
 */
export function initTouchInput(handlers) {
  const buttons = {
    'btn-up':    'UP',
    'btn-down':  'DOWN',
    'btn-left':  'LEFT',
    'btn-right': 'RIGHT',
  };

  for (const [id, dir] of Object.entries(buttons)) {
    const btn = document.getElementById(id);
    if (!btn) continue;

    btn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      handlers.onDirection(dir);
    }, { passive: false });

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      handlers.onDirection(dir);
    });
  }
}

/**
 * Initialize click and touch events on the overlay element.
 * This enables mobile users to start, pause, resume, and restart the game.
 *
 * @param {{
 *   onSpace: () => void
 * }} handlers - Callback for overlay interaction (same action as space bar).
 */
export function initOverlayInput(handlers) {
  const overlay = document.getElementById('overlay');
  if (!overlay) return;

  const trigger = (e) => {
    e.preventDefault();
    handlers.onSpace();
  };

  overlay.addEventListener('click', trigger);
  overlay.addEventListener('touchstart', trigger, { passive: false });
}

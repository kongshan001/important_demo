/**
 * @fileoverview Input manager for keyboard and touch events.
 * Maps physical inputs to game actions using an event-consumption pattern.
 */

import { INPUT_CONFIG } from './config.js';

/**
 * Game action types.
 * @enum {string}
 */
export const Actions = {
  MOVE_LEFT: 'MOVE_LEFT',
  MOVE_RIGHT: 'MOVE_RIGHT',
  ROTATE_CW: 'ROTATE_CW',
  ROTATE_CCW: 'ROTATE_CCW',
  SOFT_DROP: 'SOFT_DROP',
  HARD_DROP: 'HARD_DROP',
  PAUSE: 'PAUSE',
  START: 'START',
};

/**
 * Default keyboard key-to-action mapping.
 * @type {Object<string, string>}
 */
export const DEFAULT_KEY_MAP = {
  ArrowLeft: Actions.MOVE_LEFT,
  ArrowRight: Actions.MOVE_RIGHT,
  ArrowUp: Actions.ROTATE_CW,
  ArrowDown: Actions.SOFT_DROP,
  ' ': Actions.HARD_DROP,
  KeyX: Actions.ROTATE_CW,
  KeyZ: Actions.ROTATE_CCW,
  KeyP: Actions.PAUSE,
  Escape: Actions.PAUSE,
  Enter: Actions.START,
};

/**
 * Create an input manager.
 * @param {object} [options]
 * @param {Object<string, string>} [options.keyMap] - Custom key mapping
 * @param {HTMLElement} [options.target] - Element to attach listeners to (default: document)
 * @returns {{ consumeActions: () => string[], destroy: () => void, isDown: (action: string) => boolean }}
 */
export function createInputManager(options = {}) {
  const keyMap = options.keyMap || DEFAULT_KEY_MAP;
  const target = options.target || (typeof document !== 'undefined' ? document : null);

  /** Actions queued since last consume */
  let pendingActions = [];

  /** Currently held keys (for soft drop repeat) */
  const heldKeys = new Set();

  /** DAS (Delayed Auto Shift) state */
  let dasTimer = 0;
  let dasDirection = null;

  function handleKeyDown(e) {
    const code = e.code || e.key;
    const action = keyMap[code];
    if (!action) return;

    e.preventDefault();

    if (!heldKeys.has(code)) {
      heldKeys.add(code);
      pendingActions.push(action);

      // Start DAS for left/right
      if (action === Actions.MOVE_LEFT || action === Actions.MOVE_RIGHT) {
        dasDirection = action;
        dasTimer = 0;
      }
    }
  }

  function handleKeyUp(e) {
    const code = e.code || e.key;
    heldKeys.delete(code);

    const action = keyMap[code];
    if (action === Actions.MOVE_LEFT || action === Actions.MOVE_RIGHT) {
      if (dasDirection === action) {
        dasDirection = null;
        dasTimer = 0;
      }
    }
  }

  // Attach listeners
  if (target) {
    target.addEventListener('keydown', handleKeyDown);
    target.addEventListener('keyup', handleKeyUp);
  }

  return {
    /**
     * Consume all pending actions and return them.
     * Also processes DAS for held keys.
     * @param {number} [dt=0] - Frame delta time for DAS processing
     * @returns {string[]} Array of action strings
     */
    consumeActions(dt = 0) {
      // Process DAS
      if (dasDirection && heldKeys.size > 0) {
        dasTimer += dt;
        if (dasTimer >= INPUT_CONFIG.DAS_DELAY) {
          // Start auto-repeat
          const repeatTimer = dasTimer - INPUT_CONFIG.DAS_DELAY;
          const repeats = Math.floor(repeatTimer / INPUT_CONFIG.DAS_RATE);
          for (let i = 0; i < repeats; i++) {
            pendingActions.push(dasDirection);
          }
          dasTimer = INPUT_CONFIG.DAS_DELAY + (repeatTimer % INPUT_CONFIG.DAS_RATE);
        }
      }

      const actions = [...pendingActions];
      pendingActions = [];
      return actions;
    },

    /**
     * Check if a specific action's key is currently held down.
     * @param {string} action
     * @returns {boolean}
     */
    isDown(action) {
      for (const [key, act] of Object.entries(keyMap)) {
        if (act === action && heldKeys.has(key)) {
          return true;
        }
      }
      return false;
    },

    /**
     * Remove all event listeners.
     */
    destroy() {
      if (target) {
        target.removeEventListener('keydown', handleKeyDown);
        target.removeEventListener('keyup', handleKeyUp);
      }
    },
  };
}

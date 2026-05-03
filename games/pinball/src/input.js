/**
 * @fileoverview Input manager for keyboard events.
 * Maps physical inputs to game actions.
 */

/**
 * Game action types.
 * @enum {string}
 */
export const Actions = {
  LEFT_FLIPPER: 'LEFT_FLIPPER',
  RIGHT_FLIPPER: 'RIGHT_FLIPPER',
  PLUNGER: 'PLUNGER',
  PAUSE: 'PAUSE',
  START: 'START',
};

/**
 * Default keyboard key-to-action mapping.
 * Uses e.code for layout-independent mapping.
 * @type {Object<string, string>}
 */
export const DEFAULT_KEY_MAP = {
  ArrowLeft: Actions.LEFT_FLIPPER,
  KeyA: Actions.LEFT_FLIPPER,
  ArrowRight: Actions.RIGHT_FLIPPER,
  KeyD: Actions.RIGHT_FLIPPER,
  ArrowDown: Actions.PLUNGER,
  Space: Actions.PLUNGER,
  KeyP: Actions.PAUSE,
  Escape: Actions.PAUSE,
  Enter: Actions.START,
};

/**
 * Create an input manager.
 * @param {object} [options]
 * @param {Object<string, string>} [options.keyMap] - Custom key mapping
 * @param {HTMLElement} [options.target] - Element to attach listeners to
 * @returns {{ consumeActions, isDown, destroy, isHeld, holdKey, releaseKey }}
 */
export function createInputManager(options = {}) {
  const keyMap = options.keyMap || DEFAULT_KEY_MAP;
  const target = options.target || (typeof document !== 'undefined' ? document : null);

  /** Actions queued since last consume */
  let pendingActions = [];

  /** Currently held keys (for continuous detection) */
  const heldKeys = new Set();

  function handleKeyDown(e) {
    const code = e.code || e.key;
    const action = keyMap[code];
    if (!action) return;

    e.preventDefault();

    if (!heldKeys.has(code)) {
      heldKeys.add(code);
      // Discrete actions: PAUSE, START
      if (action === Actions.PAUSE || action === Actions.START) {
        pendingActions.push(action);
      }
      // Continuous actions (flipper, plunger) are handled via isDown()
    }
  }

  function handleKeyUp(e) {
    const code = e.code || e.key;
    heldKeys.delete(code);
  }

  // Attach listeners
  if (target) {
    target.addEventListener('keydown', handleKeyDown);
    target.addEventListener('keyup', handleKeyUp);
  }

  return {
    /**
     * Consume all pending discrete actions and return them.
     * @returns {string[]}
     */
    consumeActions() {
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

    /**
     * Check if a specific key code is currently held down.
     * @param {string} code
     * @returns {boolean}
     */
    isHeld(code) {
      return heldKeys.has(code);
    },

    /**
     * Programmatically hold a key.
     * @param {string} code
     */
    holdKey(code) {
      heldKeys.add(code);
    },

    /**
     * Programmatically release a key.
     * @param {string} code
     */
    releaseKey(code) {
      heldKeys.delete(code);
    },
  };
}

/**
 * @fileoverview Input manager for keyboard and touch events.
 * Maps physical inputs to game actions.
 */

/**
 * Game action types.
 * @enum {string}
 */
export const Actions = {
  MOVE_LEFT: 'MOVE_LEFT',
  MOVE_RIGHT: 'MOVE_RIGHT',
  SHOOT: 'SHOOT',
  PAUSE: 'PAUSE',
  START: 'START',
};

/**
 * Default keyboard key-to-action mapping.
 * Uses e.code for layout-independent mapping.
 * @type {Object<string, string>}
 */
export const DEFAULT_KEY_MAP = {
  ArrowLeft: Actions.MOVE_LEFT,
  ArrowRight: Actions.MOVE_RIGHT,
  ArrowUp: Actions.SHOOT,
  Space: Actions.SHOOT,
  KeyA: Actions.MOVE_LEFT,
  KeyD: Actions.MOVE_RIGHT,
  KeyP: Actions.PAUSE,
  Escape: Actions.PAUSE,
  Enter: Actions.START,
};

/**
 * Create an input manager.
 * @param {object} [options]
 * @param {Object<string, string>} [options.keyMap] - Custom key mapping
 * @param {HTMLElement} [options.target] - Element to attach listeners to
 * @returns {{ consumeActions: () => string[], isDown: (action: string) => boolean, destroy: () => void }}
 */
export function createInputManager(options = {}) {
  const keyMap = options.keyMap || DEFAULT_KEY_MAP;
  const target = options.target || (typeof document !== 'undefined' ? document : null);

  /** Actions queued since last consume */
  let pendingActions = [];

  /** Currently held keys (for continuous movement detection) */
  const heldKeys = new Set();

  function handleKeyDown(e) {
    const code = e.code || e.key;
    const action = keyMap[code];
    if (!action) return;

    e.preventDefault();

    if (!heldKeys.has(code)) {
      heldKeys.add(code);
      // Only SHOOT and START/PAUSE go through as discrete events
      if (action === Actions.SHOOT || action === Actions.PAUSE || action === Actions.START) {
        pendingActions.push(action);
      }
      // MOVE_LEFT/MOVE_RIGHT are handled via isDown() for continuous motion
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
     * @returns {string[]} Array of action strings
     */
    consumeActions() {
      const actions = [...pendingActions];
      pendingActions = [];
      return actions;
    },

    /**
     * Check if a specific action's key is currently held down.
     * Used for continuous movement.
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
     * Lower-level than isDown(action) -- works directly with key codes.
     * Useful for touch controls that simulate specific keys.
     * @param {string} code - Key code (e.g. 'ArrowLeft')
     * @returns {boolean}
     */
    isHeld(code) {
      return heldKeys.has(code);
    },

    /**
     * Programmatically hold a key (for touch controls).
     * @param {string} code - Key code to hold
     */
    holdKey(code) {
      heldKeys.add(code);
    },

    /**
     * Programmatically release a key (for touch controls).
     * @param {string} code - Key code to release
     */
    releaseKey(code) {
      heldKeys.delete(code);
    },
  };
}

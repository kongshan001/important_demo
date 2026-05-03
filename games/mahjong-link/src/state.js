import { GAME_STATE } from './config.js';

/**
 * Valid state transitions map.
 */
const TRANSITIONS = {
  [GAME_STATE.READY]: [GAME_STATE.PLAYING],
  [GAME_STATE.PLAYING]: [GAME_STATE.PAUSED, GAME_STATE.GAME_OVER, GAME_STATE.LEVEL_COMPLETE],
  [GAME_STATE.PAUSED]: [GAME_STATE.PLAYING, GAME_STATE.READY],
  [GAME_STATE.GAME_OVER]: [GAME_STATE.READY],
  [GAME_STATE.LEVEL_COMPLETE]: [GAME_STATE.READY],
};

/**
 * Create a finite state machine for game state management.
 * @param {string} initialState
 * @returns {{ getState, transition, canTransition, onTransition, reset }}
 */
export function createStateMachine(initialState = GAME_STATE.READY) {
  let currentState = initialState;
  const listeners = [];

  return {
    /**
     * Get the current state.
     * @returns {string}
     */
    getState() {
      return currentState;
    },

    /**
     * Attempt a state transition.
     * @param {string} newState
     * @returns {boolean} true if transition succeeded
     */
    transition(newState) {
      if (!TRANSITIONS[currentState]) return false;
      if (!TRANSITIONS[currentState].includes(newState)) return false;
      const oldState = currentState;
      currentState = newState;
      for (const listener of listeners) {
        listener(oldState, newState);
      }
      return true;
    },

    /**
     * Check if a transition is valid from the current state.
     * @param {string} newState
     * @returns {boolean}
     */
    canTransition(newState) {
      if (!TRANSITIONS[currentState]) return false;
      return TRANSITIONS[currentState].includes(newState);
    },

    /**
     * Register a listener for state changes.
     * @param {function} callback - called with (oldState, newState)
     * @returns {function} unsubscribe function
     */
    onTransition(callback) {
      listeners.push(callback);
      return () => {
        const idx = listeners.indexOf(callback);
        if (idx >= 0) listeners.splice(idx, 1);
      };
    },

    /**
     * Reset the state machine to its initial state.
     * @param {string} [state] - optional state to reset to
     */
    reset(state) {
      currentState = state || initialState;
    },
  };
}

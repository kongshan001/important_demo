/**
 * @fileoverview Game state machine implementing WAITING/PLAYING/PAUSED/GAME_OVER states.
 * Validates state transitions and notifies listeners.
 */

import { GameState } from './config.js';

/** Valid state transitions map */
const VALID_TRANSITIONS = {
  [GameState.WAITING]: [GameState.PLAYING],
  [GameState.PLAYING]: [GameState.PAUSED, GameState.GAME_OVER, GameState.WAITING],
  [GameState.PAUSED]: [GameState.PLAYING, GameState.WAITING],
  [GameState.GAME_OVER]: [GameState.WAITING],
};

/**
 * Create a game state machine.
 * @returns {{ getState: () => string, transition: (newState: string) => boolean, reset: () => void, onStateChange: (callback: function) => void }}
 */
export function createStateMachine() {
  let currentState = GameState.WAITING;
  const listeners = [];

  return {
    /**
     * Get the current game state.
     * @returns {string} Current state
     */
    getState() {
      return currentState;
    },

    /**
     * Attempt to transition to a new state.
     * @param {string} newState - Target state
     * @returns {boolean} True if transition succeeded
     */
    transition(newState) {
      if (!Object.values(GameState).includes(newState)) {
        return false;
      }
      const allowed = VALID_TRANSITIONS[currentState];
      if (!allowed || !allowed.includes(newState)) {
        return false;
      }
      const oldState = currentState;
      currentState = newState;
      for (const cb of listeners) {
        cb(newState, oldState);
      }
      return true;
    },

    /**
     * Reset the state machine to WAITING.
     */
    reset() {
      currentState = GameState.WAITING;
    },

    /**
     * Register a callback for state changes.
     * @param {function} callback - Called with (newState, oldState)
     */
    onStateChange(callback) {
      listeners.push(callback);
    },

    /**
     * Check if the game is currently in a playable state.
     * @returns {boolean}
     */
    isPlaying() {
      return currentState === GameState.PLAYING;
    },

    /**
     * Check if the game is paused.
     * @returns {boolean}
     */
    isPaused() {
      return currentState === GameState.PAUSED;
    },

    /**
     * Check if the game is over.
     * @returns {boolean}
     */
    isGameOver() {
      return currentState === GameState.GAME_OVER;
    },

    /**
     * Check if the game is waiting to start.
     * @returns {boolean}
     */
    isWaiting() {
      return currentState === GameState.WAITING;
    },
  };
}

/**
 * @fileoverview Game state machine implementing READY/PLAYING/PAUSED/GAME_OVER/LEVEL_COMPLETE/RESPAWNING.
 * Validates state transitions and notifies listeners.
 */

import { GameState } from './config.js';

/** Valid state transitions map */
const VALID_TRANSITIONS = {
  [GameState.READY]: [GameState.PLAYING],
  [GameState.PLAYING]: [GameState.PAUSED, GameState.GAME_OVER, GameState.LEVEL_COMPLETE, GameState.RESPAWNING],
  [GameState.PAUSED]: [GameState.PLAYING, GameState.READY],
  [GameState.GAME_OVER]: [GameState.READY],
  [GameState.LEVEL_COMPLETE]: [GameState.PLAYING, GameState.READY],
  [GameState.RESPAWNING]: [GameState.PLAYING, GameState.GAME_OVER],
};

/**
 * Create a game state machine.
 * @returns {{ getState, transition, reset, onStateChange, isPlaying, isPaused, isGameOver, isReady, isLevelComplete, isRespawning }}
 */
export function createStateMachine() {
  let currentState = GameState.READY;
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
     * Reset the state machine to READY.
     */
    reset() {
      currentState = GameState.READY;
    },

    /**
     * Register a callback for state changes.
     * @param {function} callback - Called with (newState, oldState)
     */
    onStateChange(callback) {
      listeners.push(callback);
    },

    isPlaying() {
      return currentState === GameState.PLAYING;
    },

    isPaused() {
      return currentState === GameState.PAUSED;
    },

    isGameOver() {
      return currentState === GameState.GAME_OVER;
    },

    isReady() {
      return currentState === GameState.READY;
    },

    isLevelComplete() {
      return currentState === GameState.LEVEL_COMPLETE;
    },

    isRespawning() {
      return currentState === GameState.RESPAWNING;
    },
  };
}

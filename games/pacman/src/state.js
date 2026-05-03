/**
 * @fileoverview Game state machine for Pac-Man.
 * Manages transitions between READY, PLAYING, DYING, PAUSED,
 * GAME_OVER, and LEVEL_COMPLETE states.
 */

import { GAME_STATE } from './config.js';

/** Valid state transitions map */
const TRANSITIONS = {
  [GAME_STATE.READY]: [GAME_STATE.PLAYING],
  [GAME_STATE.PLAYING]: [GAME_STATE.DYING, GAME_STATE.PAUSED, GAME_STATE.GAME_OVER, GAME_STATE.LEVEL_COMPLETE],
  [GAME_STATE.DYING]: [GAME_STATE.READY, GAME_STATE.GAME_OVER],
  [GAME_STATE.PAUSED]: [GAME_STATE.PLAYING, GAME_STATE.READY],
  [GAME_STATE.GAME_OVER]: [GAME_STATE.READY],
  [GAME_STATE.LEVEL_COMPLETE]: [GAME_STATE.READY],
};

/**
 * Create a game state machine.
 *
 * @returns {{ getState, transition, reset, isReady, isPlaying,
 *             isDying, isPaused, isGameOver, isLevelComplete, onStateChange }}
 */
export function createStateMachine() {
  let currentState = GAME_STATE.READY;
  let listeners = [];

  /**
   * Get the current state.
   * @returns {string}
   */
  function getState() {
    return currentState;
  }

  /**
   * Attempt a state transition.
   * @param {string} newState - Target state.
   * @returns {boolean} True if transition succeeded.
   */
  function transition(newState) {
    const allowed = TRANSITIONS[currentState];
    if (!allowed || !allowed.includes(newState)) {
      return false;
    }
    const oldState = currentState;
    currentState = newState;
    notifyListeners(oldState, newState);
    return true;
  }

  /**
   * Reset state machine to initial state (READY).
   */
  function reset() {
    const oldState = currentState;
    currentState = GAME_STATE.READY;
    notifyListeners(oldState, currentState);
  }

  /**
   * Register a listener for state changes.
   * @param {function} callback - Called with (oldState, newState).
   * @returns {function} Unsubscribe function.
   */
  function onStateChange(callback) {
    listeners.push(callback);
    return () => {
      listeners = listeners.filter((l) => l !== callback);
    };
  }

  function notifyListeners(oldState, newState) {
    for (const cb of listeners) {
      cb(oldState, newState);
    }
  }

  /** Check if in ready state. */
  function isReady() {
    return currentState === GAME_STATE.READY;
  }

  /** Check if currently playing. */
  function isPlaying() {
    return currentState === GAME_STATE.PLAYING;
  }

  /** Check if dying animation is playing. */
  function isDying() {
    return currentState === GAME_STATE.DYING;
  }

  /** Check if paused. */
  function isPaused() {
    return currentState === GAME_STATE.PAUSED;
  }

  /** Check if game over. */
  function isGameOver() {
    return currentState === GAME_STATE.GAME_OVER;
  }

  /** Check if level complete. */
  function isLevelComplete() {
    return currentState === GAME_STATE.LEVEL_COMPLETE;
  }

  return {
    getState,
    transition,
    reset,
    isReady,
    isPlaying,
    isDying,
    isPaused,
    isGameOver,
    isLevelComplete,
    onStateChange,
  };
}

/**
 * @fileoverview Game state machine for Sokoban.
 * Manages transitions between LEVEL_SELECT, PLAYING, LEVEL_COMPLETE, and PAUSED states.
 */

import { GAME_STATE } from './config.js';

/** Valid state transitions map */
const TRANSITIONS = {
  [GAME_STATE.LEVEL_SELECT]: [GAME_STATE.PLAYING],
  [GAME_STATE.PLAYING]: [GAME_STATE.LEVEL_COMPLETE, GAME_STATE.PAUSED, GAME_STATE.LEVEL_SELECT],
  [GAME_STATE.LEVEL_COMPLETE]: [GAME_STATE.LEVEL_SELECT, GAME_STATE.PLAYING],
  [GAME_STATE.PAUSED]: [GAME_STATE.PLAYING, GAME_STATE.LEVEL_SELECT],
};

/**
 * Create a game state machine.
 *
 * @returns {{ getState, transition, reset, isLevelSelect, isPlaying,
 *             isLevelComplete, isPaused, onStateChange }}
 */
export function createStateMachine() {
  let currentState = GAME_STATE.LEVEL_SELECT;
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
   * Reset state machine to initial state (LEVEL_SELECT).
   */
  function reset() {
    const oldState = currentState;
    currentState = GAME_STATE.LEVEL_SELECT;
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

  /** Check if in level select state. */
  function isLevelSelect() {
    return currentState === GAME_STATE.LEVEL_SELECT;
  }

  /** Check if currently playing. */
  function isPlaying() {
    return currentState === GAME_STATE.PLAYING;
  }

  /** Check if level is complete. */
  function isLevelComplete() {
    return currentState === GAME_STATE.LEVEL_COMPLETE;
  }

  /** Check if paused. */
  function isPaused() {
    return currentState === GAME_STATE.PAUSED;
  }

  return {
    getState,
    transition,
    reset,
    isLevelSelect,
    isPlaying,
    isLevelComplete,
    isPaused,
    onStateChange,
  };
}

/**
 * Game State Machine
 * Manages transitions between WAITING, PLAYING, and GAME_OVER states.
 */
import { STATE_WAITING, STATE_PLAYING, STATE_GAME_OVER } from './config.js';

/**
 * Valid state transitions:
 * WAITING -> PLAYING   (user clicks/presses space)
 * PLAYING -> GAME_OVER (collision)
 * GAME_OVER -> WAITING (user clicks to restart)
 */
const VALID_TRANSITIONS = {
  [STATE_WAITING]: [STATE_PLAYING],
  [STATE_PLAYING]: [STATE_GAME_OVER],
  [STATE_GAME_OVER]: [STATE_WAITING]
};

export class GameStateMachine {
  /**
   * Create a state machine starting in WAITING state.
   */
  constructor() {
    this.state = STATE_WAITING;
    this._onEnter = {};
    this._onExit = {};
  }

  /**
   * Register a callback for when entering a state.
   * @param {string} state - Target state
   * @param {Function} callback - Called with (newState, oldState) when entering
   */
  onEnter(state, callback) {
    if (!this._onEnter[state]) {
      this._onEnter[state] = [];
    }
    this._onEnter[state].push(callback);
  }

  /**
   * Register a callback for when exiting a state.
   * @param {string} state - Source state
   * @param {Function} callback - Called with (oldState, newState) when exiting
   */
  onExit(state, callback) {
    if (!this._onExit[state]) {
      this._onExit[state] = [];
    }
    this._onExit[state].push(callback);
  }

  /**
   * Attempt to transition to a new state.
   * Validates the transition and fires callbacks.
   * @param {string} newState - Target state
   * @returns {boolean} True if transition succeeded
   */
  transition(newState) {
    const allowed = VALID_TRANSITIONS[this.state];
    if (!allowed || !allowed.includes(newState)) {
      return false;
    }

    const oldState = this.state;

    // Fire exit callbacks
    if (this._onExit[oldState]) {
      for (const cb of this._onExit[oldState]) {
        cb(oldState, newState);
      }
    }

    this.state = newState;

    // Fire enter callbacks
    if (this._onEnter[newState]) {
      for (const cb of this._onEnter[newState]) {
        cb(newState, oldState);
      }
    }

    return true;
  }

  /**
   * Check if currently in a given state.
   * @param {string} state
   * @returns {boolean}
   */
  is(state) {
    return this.state === state;
  }

  /**
   * Reset to initial WAITING state without callbacks.
   */
  reset() {
    this.state = STATE_WAITING;
  }
}

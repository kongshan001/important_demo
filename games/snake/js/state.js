/**
 * Game State Machine Module
 *
 * Manages game state transitions and provides factory functions for state objects.
 * No DOM dependencies.
 *
 * @module state
 */

'use strict';

import { GameState, BASE_INTERVAL } from './config.js';

/**
 * Create an initial game state object.
 *
 * @returns {{
 *   state: string,
 *   score: number,
 *   level: number,
 *   foodEaten: number,
 *   moveInterval: number,
 *   highScore: number
 * }}
 */
export function createGameState() {
  return {
    state: GameState.WAITING,
    score: 0,
    level: 1,
    foodEaten: 0,
    moveInterval: BASE_INTERVAL,
    highScore: 0,
  };
}

/**
 * Attempt to transition to a new state.
 * Returns the new state string, or the old state if the transition is invalid.
 *
 * Allowed transitions:
 *   WAITING -> PLAYING
 *   PLAYING -> PAUSED
 *   PLAYING -> GAME_OVER
 *   PAUSED -> PLAYING
 *   GAME_OVER -> PLAYING (restart)
 *
 * @param {string} currentState - The current game state.
 * @param {string} newState - The desired target state.
 * @returns {string} The resulting state after the transition attempt.
 */
export function transition(currentState, newState) {
  const allowed = {
    [GameState.WAITING]: [GameState.PLAYING],
    [GameState.PLAYING]: [GameState.PAUSED, GameState.GAME_OVER],
    [GameState.PAUSED]: [GameState.PLAYING],
    [GameState.GAME_OVER]: [GameState.PLAYING],
  };

  const validTargets = allowed[currentState];
  if (!validTargets || !validTargets.includes(newState)) {
    return currentState;
  }

  return newState;
}

/**
 * Handle the "space action" based on the current state.
 * Determines the next state when the user presses space or taps the overlay.
 *
 * - WAITING -> PLAYING (start game)
 * - PLAYING -> PAUSED (pause)
 * - PAUSED -> PLAYING (resume)
 * - GAME_OVER -> PLAYING (restart, caller should reset game data)
 *
 * @param {string} currentState - The current game state.
 * @returns {string} The new state after the action.
 */
export function handleSpaceAction(currentState) {
  switch (currentState) {
    case GameState.WAITING:
      return transition(currentState, GameState.PLAYING);
    case GameState.PLAYING:
      return transition(currentState, GameState.PAUSED);
    case GameState.PAUSED:
      return transition(currentState, GameState.PLAYING);
    case GameState.GAME_OVER:
      return transition(currentState, GameState.PLAYING);
    default:
      return currentState;
  }
}

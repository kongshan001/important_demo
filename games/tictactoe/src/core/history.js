/**
 * @fileoverview Snapshot-based undo history for Tic-Tac-Toe.
 * Stores complete board snapshots for undo operations.
 * Supports batch undo (PVP: 1 step, AI mode: 2 steps to undo both AI and player move).
 * Pure data operations, no DOM dependencies.
 */

import { UNDO_BATCH_PVP, UNDO_BATCH_AI, GAME_MODE } from '../config.js';

/**
 * Create a new history manager.
 * @returns {{ past: Array, present: Object }} History state with past snapshots and present state.
 */
export function createHistory() {
  return {
    past: [],
    present: null,
  };
}

/**
 * Initialize history with an initial state snapshot.
 * @param {{ past: Array, present: Object|null }} history - History state.
 * @param {Object} snapshot - The initial game state snapshot.
 * @returns {{ past: Array, present: Object }} Updated history.
 */
export function initHistory(history, snapshot) {
  return {
    past: [],
    present: { ...snapshot },
  };
}

/**
 * Push a new state snapshot onto the history.
 * @param {{ past: Array, present: Object|null }} history - Current history state.
 * @param {Object} snapshot - New state to record.
 * @returns {{ past: Array, present: Object }} Updated history.
 */
export function pushSnapshot(history, snapshot) {
  return {
    past: [...history.past, history.present],
    present: { ...snapshot },
  };
}

/**
 * Undo the last N steps (batch undo).
 * In PVP mode, undoes 2 steps (opponent + current player).
 * In AI mode, undoes 2 steps (AI move + player move).
 * @param {{ past: Array, present: Object|null }} history - Current history state.
 * @param {string} mode - GAME_MODE.PVP or GAME_MODE.AI.
 * @returns {{ history: { past: Array, present: Object }, undone: boolean }}
 *   Updated history and whether undo was performed.
 */
export function undoBatch(history, mode) {
  const steps = mode === GAME_MODE.AI ? UNDO_BATCH_AI : UNDO_BATCH_PVP;
  return undoSteps(history, steps);
}

/**
 * Undo N steps in history.
 * @param {{ past: Array, present: Object|null }} history - Current history state.
 * @param {number} steps - Number of steps to undo.
 * @returns {{ history: { past: Array, present: Object }, undone: boolean }}
 */
export function undoSteps(history, steps) {
  if (history.past.length < steps) {
    // Undo as many as possible (at least 1)
    const actualSteps = Math.min(history.past.length, Math.max(steps, 1));
    if (history.past.length === 0) {
      return { history, undone: false };
    }
    const newPast = history.past.slice(0, -actualSteps);
    const newPresent = history.past[history.past.length - actualSteps];
    return {
      history: {
        past: newPast,
        present: { ...newPresent },
      },
      undone: true,
    };
  }
  const newPast = history.past.slice(0, -steps);
  const newPresent = history.past[history.past.length - steps];
  return {
    history: {
      past: newPast,
      present: { ...newPresent },
    },
    undone: true,
  };
}

/**
 * Check if undo is possible given the current history and mode.
 * @param {{ past: Array, present: Object|null }} history - Current history state.
 * @param {string} mode - GAME_MODE.PVP or GAME_MODE.AI.
 * @returns {boolean} True if at least one step can be undone.
 */
export function canUndo(history, mode) {
  const steps = mode === GAME_MODE.AI ? UNDO_BATCH_AI : UNDO_BATCH_PVP;
  return history.past.length >= 1;
}

/**
 * Get the number of recorded snapshots.
 * @param {{ past: Array, present: Object|null }} history - History state.
 * @returns {number} Number of past snapshots.
 */
export function getHistoryLength(history) {
  return history.past.length;
}

/**
 * Clear all history, keeping only the current present state.
 * @param {{ past: Array, present: Object|null }} history - History state.
 * @returns {{ past: Array, present: Object }} History with cleared past.
 */
export function clearHistory(history) {
  return {
    past: [],
    present: history.present ? { ...history.present } : null,
  };
}

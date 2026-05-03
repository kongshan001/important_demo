/**
 * @fileoverview Undo/Redo history system using command pattern with state snapshots.
 * Pure data operations -- no DOM dependencies.
 *
 * Usage:
 *   history.push(stateBeforeAction)   // record state before each action
 *   history.undo()                    // returns previous state; current state is saved for redo
 *   history.redo()                    // returns next state; current state is saved for undo
 */

/**
 * Create a new history manager.
 *
 * @param {number} [maxSize=1000] - Maximum number of snapshots to retain.
 * @returns {{ push, undo, redo, canUndo, canRedo, clear, getSize }}
 */
export function createHistory(maxSize = 1000) {
  let undoStack = [];
  let redoStack = [];

  /**
   * Record a state snapshot before an action.
   * @param {object} state - The game state to snapshot.
   */
  function push(state) {
    const snapshot = deepClone(state);
    undoStack.push(snapshot);
    if (undoStack.length > maxSize) {
      undoStack.shift();
    }
    // Any new action invalidates redo history
    redoStack = [];
  }

  /**
   * Undo the last action.
   * The caller should pass the current state so it can be saved for redo.
   *
   * @param {object} [currentState] - The current state to save for redo.
   *   If provided, it is pushed onto the redo stack automatically.
   *   If omitted, redo will not be available (legacy behavior for backward compat).
   * @returns {object|null} The previous state snapshot, or null if nothing to undo.
   */
  function undo(currentState) {
    if (undoStack.length === 0) return null;
    const snapshot = undoStack.pop();
    // Save current state to redo stack if provided
    if (currentState !== undefined) {
      redoStack.push(deepClone(currentState));
      if (redoStack.length > maxSize) {
        redoStack.shift();
      }
    }
    return snapshot;
  }

  /**
   * Redo a previously undone action.
   * The caller should pass the current state so it can be saved for re-undo.
   *
   * @param {object} [currentState] - The current state to save for undo.
   *   If provided, it is pushed onto the undo stack automatically.
   *   If omitted, the redo snapshot is returned but undo tracking is lost.
   * @returns {object|null} The state to restore, or null if nothing to redo.
   */
  function redo(currentState) {
    if (redoStack.length === 0) return null;
    const snapshot = redoStack.pop();
    // Save current state to undo stack if provided
    if (currentState !== undefined) {
      undoStack.push(deepClone(currentState));
      if (undoStack.length > maxSize) {
        undoStack.shift();
      }
    }
    return snapshot;
  }

  /**
   * Push a state onto the redo stack (used when undoing).
   * @param {object} state - The state being undone from.
   * @deprecated Pass currentState to undo() instead.
   */
  function pushRedo(state) {
    redoStack.push(deepClone(state));
    if (redoStack.length > maxSize) {
      redoStack.shift();
    }
  }

  /**
   * Check if undo is available.
   * @returns {boolean}
   */
  function canUndo() {
    return undoStack.length > 0;
  }

  /**
   * Check if redo is available.
   * @returns {boolean}
   */
  function canRedo() {
    return redoStack.length > 0;
  }

  /**
   * Clear all history.
   */
  function clear() {
    undoStack = [];
    redoStack = [];
  }

  /**
   * Get the current size of both stacks.
   * @returns {{ undoCount: number, redoCount: number }}
   */
  function getSize() {
    return {
      undoCount: undoStack.length,
      redoCount: redoStack.length,
    };
  }

  return {
    push,
    undo,
    redo,
    pushRedo,
    canUndo,
    canRedo,
    clear,
    getSize,
  };
}

/**
 * Deep clone a simple data object (no functions, no cycles).
 * @param {object} obj
 * @returns {object}
 */
function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * @fileoverview Input manager for Sokoban.
 * Maps keyboard events to game actions using a consume-actions pattern.
 * Supports keyboard input only; touch support would be added in a separate module.
 */

import { ACTION } from './config.js';

/** Map of keyboard keys to actions */
const KEY_MAP = {
  ArrowUp: ACTION.MOVE_UP,
  ArrowDown: ACTION.MOVE_DOWN,
  ArrowLeft: ACTION.MOVE_LEFT,
  ArrowRight: ACTION.MOVE_RIGHT,
  w: ACTION.MOVE_UP,
  W: ACTION.MOVE_UP,
  s: ACTION.MOVE_DOWN,
  S: ACTION.MOVE_DOWN,
  a: ACTION.MOVE_LEFT,
  A: ACTION.MOVE_LEFT,
  d: ACTION.MOVE_RIGHT,
  D: ACTION.MOVE_RIGHT,
  z: ACTION.UNDO,
  Z: ACTION.UNDO,
  y: ACTION.REDO,
  Y: ACTION.REDO,
  r: ACTION.RESET,
  R: ACTION.RESET,
  Escape: ACTION.SELECT_LEVEL,
  p: ACTION.PAUSE,
  P: ACTION.PAUSE,
};

/** Keys that also trigger with Ctrl modifier */
const CTRL_KEY_MAP = {
  z: ACTION.UNDO,
  Z: ACTION.UNDO,
  y: ACTION.REDO,
  Y: ACTION.REDO,
};

/**
 * Create an input manager that listens to keyboard events.
 *
 * @param {HTMLElement} [target=window] - The element to attach event listeners to.
 * @returns {{ init, destroy, consumeActions, getActions }}
 */
export function createInputManager(target = null) {
  const eventTarget = target || (typeof window !== 'undefined' ? window : null);
  let actionQueue = [];
  let bound = false;

  /** @type {function|null} */
  let keydownHandler = null;

  /**
   * Initialize event listeners.
   */
  function init() {
    if (!eventTarget || bound) return;
    keydownHandler = handleKeyDown;
    eventTarget.addEventListener('keydown', keydownHandler);
    bound = true;
  }

  /**
   * Remove event listeners.
   */
  function destroy() {
    if (!eventTarget || !bound || !keydownHandler) return;
    eventTarget.removeEventListener('keydown', keydownHandler);
    bound = false;
    keydownHandler = null;
  }

  /**
   * Handle a keydown event and queue the corresponding action.
   * Can also be called directly in tests.
   * @param {KeyboardEvent|{key:string,ctrlKey:boolean,metaKey:boolean,preventDefault:function}} e
   */
  function handleKeyDown(e) {
    const ctrlOrMeta = e.ctrlKey || e.metaKey;

    if (ctrlOrMeta) {
      const action = CTRL_KEY_MAP[e.key];
      if (action) {
        actionQueue.push(action);
        if (e.preventDefault) e.preventDefault();
        return;
      }
    }

    const action = KEY_MAP[e.key];
    if (action) {
      actionQueue.push(action);
      if (e.preventDefault) e.preventDefault();
    }
  }

  /**
   * Consume all queued actions, clearing the queue.
   * @returns {string[]} Array of actions that occurred since last consume.
   */
  function consumeActions() {
    const actions = [...actionQueue];
    actionQueue = [];
    return actions;
  }

  /**
   * Peek at queued actions without clearing.
   * @returns {string[]}
   */
  function getActions() {
    return [...actionQueue];
  }

  return {
    init,
    destroy,
    consumeActions,
    getActions,
    handleKeyDown,
  };
}

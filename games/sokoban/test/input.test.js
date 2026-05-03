/**
 * @fileoverview Tests for the input manager.
 */
import { describe, it, expect } from 'vitest';
import { ACTION } from '../src/config.js';
import { createInputManager } from '../src/input.js';

/**
 * Simulate a keydown event.
 * @param {object} mgr - Input manager.
 * @param {string} key - Key name.
 * @param {boolean} [ctrlKey=false] - Ctrl key pressed.
 * @param {boolean} [metaKey=false] - Meta key pressed.
 */
function pressKey(mgr, key, ctrlKey = false, metaKey = false) {
  mgr.handleKeyDown({ key, ctrlKey, metaKey, preventDefault: () => {} });
}

describe('createInputManager', () => {
  it('should start with empty action queue', () => {
    const mgr = createInputManager();
    expect(mgr.consumeActions()).toEqual([]);
  });

  it('should map ArrowUp to MOVE_UP', () => {
    const mgr = createInputManager();
    pressKey(mgr, 'ArrowUp');
    expect(mgr.consumeActions()).toEqual([ACTION.MOVE_UP]);
  });

  it('should map ArrowDown to MOVE_DOWN', () => {
    const mgr = createInputManager();
    pressKey(mgr, 'ArrowDown');
    expect(mgr.consumeActions()).toEqual([ACTION.MOVE_DOWN]);
  });

  it('should map ArrowLeft to MOVE_LEFT', () => {
    const mgr = createInputManager();
    pressKey(mgr, 'ArrowLeft');
    expect(mgr.consumeActions()).toEqual([ACTION.MOVE_LEFT]);
  });

  it('should map ArrowRight to MOVE_RIGHT', () => {
    const mgr = createInputManager();
    pressKey(mgr, 'ArrowRight');
    expect(mgr.consumeActions()).toEqual([ACTION.MOVE_RIGHT]);
  });

  it('should map WASD to movement actions', () => {
    const mgr = createInputManager();
    pressKey(mgr, 'w');
    pressKey(mgr, 'a');
    pressKey(mgr, 's');
    pressKey(mgr, 'd');

    const actions = mgr.consumeActions();
    expect(actions).toEqual([
      ACTION.MOVE_UP,
      ACTION.MOVE_LEFT,
      ACTION.MOVE_DOWN,
      ACTION.MOVE_RIGHT,
    ]);
  });

  it('should map uppercase WASD to movement actions', () => {
    const mgr = createInputManager();
    pressKey(mgr, 'W');
    pressKey(mgr, 'A');

    const actions = mgr.consumeActions();
    expect(actions).toContain(ACTION.MOVE_UP);
    expect(actions).toContain(ACTION.MOVE_LEFT);
  });

  it('should map z to UNDO', () => {
    const mgr = createInputManager();
    pressKey(mgr, 'z');
    expect(mgr.consumeActions()).toEqual([ACTION.UNDO]);
  });

  it('should map y to REDO', () => {
    const mgr = createInputManager();
    pressKey(mgr, 'y');
    expect(mgr.consumeActions()).toEqual([ACTION.REDO]);
  });

  it('should map Ctrl+Z to UNDO', () => {
    const mgr = createInputManager();
    pressKey(mgr, 'z', true);
    expect(mgr.consumeActions()).toEqual([ACTION.UNDO]);
  });

  it('should map Ctrl+Y to REDO', () => {
    const mgr = createInputManager();
    pressKey(mgr, 'y', true);
    expect(mgr.consumeActions()).toEqual([ACTION.REDO]);
  });

  it('should map r to RESET', () => {
    const mgr = createInputManager();
    pressKey(mgr, 'r');
    expect(mgr.consumeActions()).toEqual([ACTION.RESET]);
  });

  it('should map Escape to SELECT_LEVEL', () => {
    const mgr = createInputManager();
    pressKey(mgr, 'Escape');
    expect(mgr.consumeActions()).toEqual([ACTION.SELECT_LEVEL]);
  });

  it('should map p to PAUSE', () => {
    const mgr = createInputManager();
    pressKey(mgr, 'p');
    expect(mgr.consumeActions()).toEqual([ACTION.PAUSE]);
  });

  it('should ignore unmapped keys', () => {
    const mgr = createInputManager();
    pressKey(mgr, 'x');
    pressKey(mgr, '1');
    pressKey(mgr, 'Enter');
    expect(mgr.consumeActions()).toEqual([]);
  });

  it('should clear queue on consume', () => {
    const mgr = createInputManager();
    pressKey(mgr, 'w');
    mgr.consumeActions();
    expect(mgr.consumeActions()).toEqual([]);
  });

  it('should return copies from getActions without clearing', () => {
    const mgr = createInputManager();
    pressKey(mgr, 'w');
    const peek = mgr.getActions();
    expect(peek).toEqual([ACTION.MOVE_UP]);
    expect(mgr.getActions()).toEqual([ACTION.MOVE_UP]);
    mgr.consumeActions();
    expect(mgr.getActions()).toEqual([]);
  });

  it('should queue multiple actions', () => {
    const mgr = createInputManager();
    pressKey(mgr, 'w');
    pressKey(mgr, 'w');
    pressKey(mgr, 'd');
    expect(mgr.consumeActions()).toHaveLength(3);
  });
});

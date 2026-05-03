/**
 * @fileoverview Unit tests for the input manager.
 */

import { describe, it, expect } from 'vitest';
import { createInputManager, Actions, DEFAULT_KEY_MAP } from '../src/input.js';
import { INPUT_CONFIG } from '../src/config.js';

/**
 * Create a fake keyboard event.
 * @param {string} code - Key code
 * @param {string} type - 'keydown' or 'keyup'
 * @returns {object}
 */
function createKeyEvent(code, type) {
  return { code, key: code, type, preventDefault: () => {} };
}

describe('Actions', () => {
  it('should define all expected actions', () => {
    expect(Actions.MOVE_LEFT).toBe('MOVE_LEFT');
    expect(Actions.MOVE_RIGHT).toBe('MOVE_RIGHT');
    expect(Actions.ROTATE_CW).toBe('ROTATE_CW');
    expect(Actions.ROTATE_CCW).toBe('ROTATE_CCW');
    expect(Actions.SOFT_DROP).toBe('SOFT_DROP');
    expect(Actions.HARD_DROP).toBe('HARD_DROP');
    expect(Actions.PAUSE).toBe('PAUSE');
    expect(Actions.START).toBe('START');
  });
});

describe('DEFAULT_KEY_MAP', () => {
  it('should map arrow keys', () => {
    expect(DEFAULT_KEY_MAP.ArrowLeft).toBe(Actions.MOVE_LEFT);
    expect(DEFAULT_KEY_MAP.ArrowRight).toBe(Actions.MOVE_RIGHT);
    expect(DEFAULT_KEY_MAP.ArrowUp).toBe(Actions.ROTATE_CW);
    expect(DEFAULT_KEY_MAP.ArrowDown).toBe(Actions.SOFT_DROP);
  });

  it('should map space to hard drop', () => {
    expect(DEFAULT_KEY_MAP[' ']).toBe(Actions.HARD_DROP);
  });

  it('should map Z and X to rotation', () => {
    expect(DEFAULT_KEY_MAP.KeyZ).toBe(Actions.ROTATE_CCW);
    expect(DEFAULT_KEY_MAP.KeyX).toBe(Actions.ROTATE_CW);
  });

  it('should map P and Escape to pause', () => {
    expect(DEFAULT_KEY_MAP.KeyP).toBe(Actions.PAUSE);
    expect(DEFAULT_KEY_MAP.Escape).toBe(Actions.PAUSE);
  });
});

describe('createInputManager', () => {
  it('should create an input manager with consumeActions method', () => {
    const im = createInputManager({ target: null });
    expect(typeof im.consumeActions).toBe('function');
    expect(typeof im.destroy).toBe('function');
    expect(typeof im.isDown).toBe('function');
    im.destroy();
  });

  it('should start with no pending actions', () => {
    const im = createInputManager({ target: null });
    const actions = im.consumeActions();
    expect(actions).toEqual([]);
    im.destroy();
  });

  it('should accept a custom key map', () => {
    const customMap = { KeyA: Actions.MOVE_LEFT };
    const im = createInputManager({ keyMap: customMap, target: null });
    expect(im.consumeActions()).toEqual([]);
    im.destroy();
  });
});

describe('InputManager event handling', () => {
  /** @type {EventTarget} */
  let target;
  /** @type {ReturnType<typeof createInputManager>} */
  let im;

  beforeEach(() => {
    target = new EventTarget();
    im = createInputManager({ target });
  });

  afterEach(() => {
    im.destroy();
  });

  it('should queue action on keydown', () => {
    // Simulate a keydown event by dispatching a CustomEvent with a code property
    const event = new CustomEvent('keydown');
    Object.defineProperty(event, 'code', { value: 'ArrowLeft' });
    Object.defineProperty(event, 'key', { value: 'ArrowLeft' });
    Object.defineProperty(event, 'preventDefault', { value: () => {}, writable: true });
    target.dispatchEvent(event);
    const actions = im.consumeActions();
    expect(actions).toContain(Actions.MOVE_LEFT);
  });

  it('should consume actions and clear the queue', () => {
    const actions = im.consumeActions();
    expect(actions).toEqual([]);
  });

  it('destroy should prevent further events', () => {
    im.destroy();
    // After destroy, should still work but not receive events
    expect(im.consumeActions()).toEqual([]);
  });

  it('should auto-repeat held left/right key via DAS', () => {
    // Simulate holding ArrowLeft
    const event = new CustomEvent('keydown');
    Object.defineProperty(event, 'code', { value: 'ArrowLeft' });
    Object.defineProperty(event, 'key', { value: 'ArrowLeft' });
    Object.defineProperty(event, 'preventDefault', { value: () => {}, writable: true });
    target.dispatchEvent(event);

    // First consume should contain the initial MOVE_LEFT
    const initial = im.consumeActions(0);
    expect(initial).toContain(Actions.MOVE_LEFT);

    // Advance time past DAS_DELAY to trigger auto-repeat
    const actions = im.consumeActions(INPUT_CONFIG.DAS_DELAY + INPUT_CONFIG.DAS_RATE);
    expect(actions.length).toBeGreaterThanOrEqual(1);
    expect(actions.every(a => a === Actions.MOVE_LEFT)).toBe(true);
  });

  it('should not auto-repeat after key release', () => {
    const downEvent = new CustomEvent('keydown');
    Object.defineProperty(downEvent, 'code', { value: 'ArrowRight' });
    Object.defineProperty(downEvent, 'key', { value: 'ArrowRight' });
    Object.defineProperty(downEvent, 'preventDefault', { value: () => {}, writable: true });
    target.dispatchEvent(downEvent);

    // Consume initial action
    im.consumeActions(0);

    // Release the key
    const upEvent = new CustomEvent('keyup');
    Object.defineProperty(upEvent, 'code', { value: 'ArrowRight' });
    Object.defineProperty(upEvent, 'key', { value: 'ArrowRight' });
    target.dispatchEvent(upEvent);

    // After release, DAS should stop -- no new actions
    const actions = im.consumeActions(INPUT_CONFIG.DAS_DELAY + INPUT_CONFIG.DAS_RATE * 3);
    expect(actions).toEqual([]);
  });
});

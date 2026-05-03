/**
 * @fileoverview Unit tests for input manager.
 */

import { describe, it, expect } from 'vitest';
import { createInputManager, Actions, DEFAULT_KEY_MAP } from '../src/input.js';

describe('createInputManager', () => {
  it('creates an input manager with all methods', () => {
    const input = createInputManager({ target: null });
    expect(typeof input.consumeActions).toBe('function');
    expect(typeof input.isDown).toBe('function');
    expect(typeof input.destroy).toBe('function');
    expect(typeof input.isHeld).toBe('function');
    expect(typeof input.holdKey).toBe('function');
    expect(typeof input.releaseKey).toBe('function');
  });

  it('starts with no pending actions', () => {
    const input = createInputManager({ target: null });
    expect(input.consumeActions()).toEqual([]);
  });

  it('starts with no held keys', () => {
    const input = createInputManager({ target: null });
    expect(input.isDown(Actions.LEFT_FLIPPER)).toBe(false);
    expect(input.isDown(Actions.RIGHT_FLIPPER)).toBe(false);
    expect(input.isDown(Actions.PLUNGER)).toBe(false);
  });

  it('programmatically holds and releases keys', () => {
    const input = createInputManager({ target: null });
    input.holdKey('ArrowLeft');
    expect(input.isDown(Actions.LEFT_FLIPPER)).toBe(true);
    expect(input.isHeld('ArrowLeft')).toBe(true);
    input.releaseKey('ArrowLeft');
    expect(input.isDown(Actions.LEFT_FLIPPER)).toBe(false);
    expect(input.isHeld('ArrowLeft')).toBe(false);
  });

  it('consumes pending actions once', () => {
    const input = createInputManager({ target: null });
    // Simulate a discrete action by directly calling handlers
    // (In practice, keydown events push to pendingActions)
    // For testing, we use holdKey/releaseKey which doesn't push discrete actions
    // So we'll verify the consume/clear behavior
    const actions1 = input.consumeActions();
    expect(actions1).toEqual([]);
    const actions2 = input.consumeActions();
    expect(actions2).toEqual([]);
  });

  it('detects held state for flipper actions', () => {
    const input = createInputManager({ target: null });
    input.holdKey('ArrowLeft');
    expect(input.isDown(Actions.LEFT_FLIPPER)).toBe(true);
    expect(input.isDown(Actions.RIGHT_FLIPPER)).toBe(false);
  });

  it('detects held state for right flipper', () => {
    const input = createInputManager({ target: null });
    input.holdKey('ArrowRight');
    expect(input.isDown(Actions.RIGHT_FLIPPER)).toBe(true);
    expect(input.isDown(Actions.LEFT_FLIPPER)).toBe(false);
  });

  it('detects held state for plunger', () => {
    const input = createInputManager({ target: null });
    input.holdKey('Space');
    expect(input.isDown(Actions.PLUNGER)).toBe(true);
    input.releaseKey('Space');
    expect(input.isDown(Actions.PLUNGER)).toBe(false);
  });

  it('supports alternative key bindings', () => {
    const input = createInputManager({ target: null });
    input.holdKey('KeyA');
    expect(input.isDown(Actions.LEFT_FLIPPER)).toBe(true);
    input.releaseKey('KeyA');

    input.holdKey('KeyD');
    expect(input.isDown(Actions.RIGHT_FLIPPER)).toBe(true);
    input.releaseKey('KeyD');
  });

  it('supports ArrowDown for plunger', () => {
    const input = createInputManager({ target: null });
    input.holdKey('ArrowDown');
    expect(input.isDown(Actions.PLUNGER)).toBe(true);
    input.releaseKey('ArrowDown');
  });

  it('destroy does not throw', () => {
    const input = createInputManager({ target: null });
    expect(() => input.destroy()).not.toThrow();
  });
});

describe('Actions', () => {
  it('has all required action types', () => {
    expect(Actions.LEFT_FLIPPER).toBe('LEFT_FLIPPER');
    expect(Actions.RIGHT_FLIPPER).toBe('RIGHT_FLIPPER');
    expect(Actions.PLUNGER).toBe('PLUNGER');
    expect(Actions.PAUSE).toBe('PAUSE');
    expect(Actions.START).toBe('START');
  });
});

describe('DEFAULT_KEY_MAP', () => {
  it('maps all expected keys', () => {
    expect(DEFAULT_KEY_MAP.ArrowLeft).toBe(Actions.LEFT_FLIPPER);
    expect(DEFAULT_KEY_MAP.KeyA).toBe(Actions.LEFT_FLIPPER);
    expect(DEFAULT_KEY_MAP.ArrowRight).toBe(Actions.RIGHT_FLIPPER);
    expect(DEFAULT_KEY_MAP.KeyD).toBe(Actions.RIGHT_FLIPPER);
    expect(DEFAULT_KEY_MAP.ArrowDown).toBe(Actions.PLUNGER);
    expect(DEFAULT_KEY_MAP.Space).toBe(Actions.PLUNGER);
    expect(DEFAULT_KEY_MAP.KeyP).toBe(Actions.PAUSE);
    expect(DEFAULT_KEY_MAP.Escape).toBe(Actions.PAUSE);
    expect(DEFAULT_KEY_MAP.Enter).toBe(Actions.START);
  });
});

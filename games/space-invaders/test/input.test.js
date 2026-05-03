/**
 * @fileoverview Tests for input manager.
 */

import { describe, it, expect } from 'vitest';
import { createInputManager, Actions, DEFAULT_KEY_MAP } from '../src/input.js';

describe('input manager', () => {
  it('should create an input manager without DOM', () => {
    const im = createInputManager({ target: null });
    expect(im).toBeDefined();
    expect(typeof im.consumeActions).toBe('function');
    expect(typeof im.isDown).toBe('function');
    expect(typeof im.destroy).toBe('function');
  });

  it('should return empty actions when no input', () => {
    const im = createInputManager({ target: null });
    expect(im.consumeActions()).toEqual([]);
  });

  it('should have correct default key mapping', () => {
    expect(DEFAULT_KEY_MAP.ArrowLeft).toBe(Actions.MOVE_LEFT);
    expect(DEFAULT_KEY_MAP.ArrowRight).toBe(Actions.MOVE_RIGHT);
    expect(DEFAULT_KEY_MAP.Space).toBe(Actions.SHOOT);
    expect(DEFAULT_KEY_MAP.ArrowUp).toBe(Actions.SHOOT);
    expect(DEFAULT_KEY_MAP.KeyA).toBe(Actions.MOVE_LEFT);
    expect(DEFAULT_KEY_MAP.KeyD).toBe(Actions.MOVE_RIGHT);
    expect(DEFAULT_KEY_MAP.KeyP).toBe(Actions.PAUSE);
    expect(DEFAULT_KEY_MAP.Enter).toBe(Actions.START);
  });

  it('should accept custom key map', () => {
    const customMap = { KeyJ: Actions.MOVE_LEFT };
    const im = createInputManager({ keyMap: customMap, target: null });
    expect(im.consumeActions()).toEqual([]);
  });

  it('should report isDown as false when no keys held', () => {
    const im = createInputManager({ target: null });
    expect(im.isDown(Actions.MOVE_LEFT)).toBe(false);
    expect(im.isDown(Actions.MOVE_RIGHT)).toBe(false);
    expect(im.isDown(Actions.SHOOT)).toBe(false);
  });

  it('should destroy without error', () => {
    const im = createInputManager({ target: null });
    expect(() => im.destroy()).not.toThrow();
  });

  describe('public key hold API', () => {
    it('should expose isHeld method', () => {
      const im = createInputManager({ target: null });
      expect(typeof im.isHeld).toBe('function');
    });

    it('should expose holdKey method', () => {
      const im = createInputManager({ target: null });
      expect(typeof im.holdKey).toBe('function');
    });

    it('should expose releaseKey method', () => {
      const im = createInputManager({ target: null });
      expect(typeof im.releaseKey).toBe('function');
    });

    it('isHeld should return false when key not held', () => {
      const im = createInputManager({ target: null });
      expect(im.isHeld('ArrowLeft')).toBe(false);
    });

    it('holdKey should make isHeld return true', () => {
      const im = createInputManager({ target: null });
      im.holdKey('ArrowLeft');
      expect(im.isHeld('ArrowLeft')).toBe(true);
    });

    it('releaseKey should make isHeld return false', () => {
      const im = createInputManager({ target: null });
      im.holdKey('ArrowLeft');
      im.releaseKey('ArrowLeft');
      expect(im.isHeld('ArrowLeft')).toBe(false);
    });

    it('holdKey should make isDown return true for mapped action', () => {
      const im = createInputManager({ target: null });
      im.holdKey('ArrowLeft');
      expect(im.isDown(Actions.MOVE_LEFT)).toBe(true);
    });

    it('holdKey should not trigger discrete actions', () => {
      const im = createInputManager({ target: null });
      im.holdKey('Space');
      // holdKey only adds to held set, does not push to pendingActions
      expect(im.consumeActions()).toEqual([]);
    });

    it('multiple holdKey calls should be idempotent', () => {
      const im = createInputManager({ target: null });
      im.holdKey('ArrowLeft');
      im.holdKey('ArrowLeft');
      im.releaseKey('ArrowLeft');
      expect(im.isHeld('ArrowLeft')).toBe(false);
    });
  });
});

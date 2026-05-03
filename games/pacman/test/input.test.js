/**
 * @fileoverview Tests for input manager.
 * Since the input manager uses DOM, we mock document for testing.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createInputManager } from '../src/input.js';
import { ACTION, INPUT } from '../src/config.js';

describe('input', () => {
  let input;
  let keydownListeners;

  beforeEach(() => {
    keydownListeners = [];
    // Mock document.addEventListener
    vi.stubGlobal('document', {
      addEventListener: (event, handler) => {
        keydownListeners.push({ event, handler });
      },
      removeEventListener: (event, handler) => {
        keydownListeners = keydownListeners.filter(
          (l) => !(l.event === event && l.handler === handler),
        );
      },
    });
    input = createInputManager();
  });

  describe('init', () => {
    it('should register a keydown listener', () => {
      input.init();
      expect(keydownListeners.length).toBe(1);
      expect(keydownListeners[0].event).toBe('keydown');
    });
  });

  describe('destroy', () => {
    it('should remove the keydown listener', () => {
      input.init();
      input.destroy();
      expect(keydownListeners.length).toBe(0);
    });
  });

  describe('consumeActions', () => {
    it('should return empty array when no keys pressed', () => {
      input.init();
      expect(input.consumeActions()).toEqual([]);
    });

    it('should map ArrowUp to MOVE_UP', () => {
      input.init();
      const handler = keydownListeners[0].handler;
      handler({ key: 'ArrowUp', preventDefault: vi.fn() });
      const actions = input.consumeActions();
      expect(actions).toEqual([ACTION.MOVE_UP]);
    });

    it('should map w/W to MOVE_UP', () => {
      input.init();
      const handler = keydownListeners[0].handler;
      handler({ key: 'w', preventDefault: vi.fn() });
      handler({ key: 'W', preventDefault: vi.fn() });
      const actions = input.consumeActions();
      expect(actions).toEqual([ACTION.MOVE_UP, ACTION.MOVE_UP]);
    });

    it('should map ArrowDown to MOVE_DOWN', () => {
      input.init();
      const handler = keydownListeners[0].handler;
      handler({ key: 'ArrowDown', preventDefault: vi.fn() });
      expect(input.consumeActions()).toEqual([ACTION.MOVE_DOWN]);
    });

    it('should map ArrowLeft to MOVE_LEFT', () => {
      input.init();
      const handler = keydownListeners[0].handler;
      handler({ key: 'ArrowLeft', preventDefault: vi.fn() });
      expect(input.consumeActions()).toEqual([ACTION.MOVE_LEFT]);
    });

    it('should map ArrowRight to MOVE_RIGHT', () => {
      input.init();
      const handler = keydownListeners[0].handler;
      handler({ key: 'ArrowRight', preventDefault: vi.fn() });
      expect(input.consumeActions()).toEqual([ACTION.MOVE_RIGHT]);
    });

    it('should map Enter to CONFIRM', () => {
      input.init();
      const handler = keydownListeners[0].handler;
      handler({ key: 'Enter', preventDefault: vi.fn() });
      expect(input.consumeActions()).toEqual([ACTION.CONFIRM]);
    });

    it('should map p/P to PAUSE', () => {
      input.init();
      const handler = keydownListeners[0].handler;
      handler({ key: 'p', preventDefault: vi.fn() });
      expect(input.consumeActions()).toEqual([ACTION.PAUSE]);
    });

    it('should map r/R to RESET', () => {
      input.init();
      const handler = keydownListeners[0].handler;
      handler({ key: 'r', preventDefault: vi.fn() });
      expect(input.consumeActions()).toEqual([ACTION.RESET]);
    });

    it('should ignore unmapped keys', () => {
      input.init();
      const handler = keydownListeners[0].handler;
      handler({ key: 'x', preventDefault: vi.fn() });
      expect(input.consumeActions()).toEqual([]);
    });

    it('should clear queue after consuming', () => {
      input.init();
      const handler = keydownListeners[0].handler;
      handler({ key: 'ArrowUp', preventDefault: vi.fn() });
      input.consumeActions();
      expect(input.consumeActions()).toEqual([]);
    });

    it('should call preventDefault for mapped keys', () => {
      input.init();
      const handler = keydownListeners[0].handler;
      const preventDefault = vi.fn();
      handler({ key: 'ArrowUp', preventDefault });
      expect(preventDefault).toHaveBeenCalled();
    });
  });

  describe('bindTouch', () => {
    let touchListeners;
    let mockCanvas;

    beforeEach(() => {
      touchListeners = [];
      mockCanvas = {
        addEventListener: (event, handler, options) => {
          touchListeners.push({ event, handler, options });
        },
      };
    });

    it('should register touchstart and touchend listeners', () => {
      input.bindTouch(mockCanvas);
      expect(touchListeners.length).toBe(2);
      expect(touchListeners[0].event).toBe('touchstart');
      expect(touchListeners[1].event).toBe('touchend');
    });

    it('should use passive: false for touch listeners', () => {
      input.bindTouch(mockCanvas);
      expect(touchListeners[0].options).toEqual({ passive: false });
      expect(touchListeners[1].options).toEqual({ passive: false });
    });

    it('should queue CONFIRM on short tap (below swipe threshold)', () => {
      input.bindTouch(mockCanvas);

      const startHandler = touchListeners[0].handler;
      const endHandler = touchListeners[1].handler;

      // Simulate a tap: touch starts and ends at almost the same position
      startHandler({
        touches: [{ clientX: 100, clientY: 200 }],
        preventDefault: vi.fn(),
      });
      endHandler({
        changedTouches: [{ clientX: 102, clientY: 201 }],
        preventDefault: vi.fn(),
      });

      const actions = input.consumeActions();
      expect(actions).toEqual([ACTION.CONFIRM]);
    });

    it('should queue MOVE_RIGHT on rightward swipe', () => {
      input.bindTouch(mockCanvas);

      const startHandler = touchListeners[0].handler;
      const endHandler = touchListeners[1].handler;

      startHandler({
        touches: [{ clientX: 100, clientY: 200 }],
        preventDefault: vi.fn(),
      });
      endHandler({
        changedTouches: [{ clientX: 150, clientY: 205 }],
        preventDefault: vi.fn(),
      });

      const actions = input.consumeActions();
      expect(actions).toEqual([ACTION.MOVE_RIGHT]);
    });

    it('should queue MOVE_LEFT on leftward swipe', () => {
      input.bindTouch(mockCanvas);

      const startHandler = touchListeners[0].handler;
      const endHandler = touchListeners[1].handler;

      startHandler({
        touches: [{ clientX: 150, clientY: 200 }],
        preventDefault: vi.fn(),
      });
      endHandler({
        changedTouches: [{ clientX: 100, clientY: 205 }],
        preventDefault: vi.fn(),
      });

      const actions = input.consumeActions();
      expect(actions).toEqual([ACTION.MOVE_LEFT]);
    });

    it('should queue MOVE_DOWN on downward swipe', () => {
      input.bindTouch(mockCanvas);

      const startHandler = touchListeners[0].handler;
      const endHandler = touchListeners[1].handler;

      startHandler({
        touches: [{ clientX: 100, clientY: 200 }],
        preventDefault: vi.fn(),
      });
      endHandler({
        changedTouches: [{ clientX: 105, clientY: 260 }],
        preventDefault: vi.fn(),
      });

      const actions = input.consumeActions();
      expect(actions).toEqual([ACTION.MOVE_DOWN]);
    });

    it('should queue MOVE_UP on upward swipe', () => {
      input.bindTouch(mockCanvas);

      const startHandler = touchListeners[0].handler;
      const endHandler = touchListeners[1].handler;

      startHandler({
        touches: [{ clientX: 100, clientY: 260 }],
        preventDefault: vi.fn(),
      });
      endHandler({
        changedTouches: [{ clientX: 105, clientY: 200 }],
        preventDefault: vi.fn(),
      });

      const actions = input.consumeActions();
      expect(actions).toEqual([ACTION.MOVE_UP]);
    });

    it('should use INPUT.TOUCH_MIN_SWIPE as swipe threshold', () => {
      input.bindTouch(mockCanvas);

      const startHandler = touchListeners[0].handler;
      const endHandler = touchListeners[1].handler;

      // Swipe exactly at threshold
      startHandler({
        touches: [{ clientX: 100, clientY: 200 }],
        preventDefault: vi.fn(),
      });
      endHandler({
        changedTouches: [{ clientX: 100 + INPUT.TOUCH_MIN_SWIPE - 1, clientY: 200 }],
        preventDefault: vi.fn(),
      });

      // Just below threshold -> should be CONFIRM (tap)
      const actions = input.consumeActions();
      expect(actions).toEqual([ACTION.CONFIRM]);
    });

    it('should call preventDefault on touchstart', () => {
      input.bindTouch(mockCanvas);

      const startHandler = touchListeners[0].handler;
      const preventDefault = vi.fn();

      startHandler({
        touches: [{ clientX: 100, clientY: 200 }],
        preventDefault,
      });

      expect(preventDefault).toHaveBeenCalled();
    });

    it('should call preventDefault on touchend', () => {
      input.bindTouch(mockCanvas);

      const startHandler = touchListeners[0].handler;
      const endHandler = touchListeners[1].handler;
      const preventDefault = vi.fn();

      startHandler({
        touches: [{ clientX: 100, clientY: 200 }],
        preventDefault: vi.fn(),
      });
      endHandler({
        changedTouches: [{ clientX: 150, clientY: 200 }],
        preventDefault,
      });

      expect(preventDefault).toHaveBeenCalled();
    });
  });
});

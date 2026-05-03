'use strict';

import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { Direction } from '../js/config.js';

/**
 * Helper: create a fake KeyboardEvent-like object.
 */
function fakeKeyboardEvent(key, options = {}) {
  return {
    key,
    ctrlKey: options.ctrlKey || false,
    metaKey: options.metaKey || false,
    preventDefault: vi.fn(),
  };
}

/**
 * Create a mock element that captures event listeners and can fire them.
 */
function createMockElement() {
  const listeners = {};
  return {
    addEventListener: vi.fn((type, fn, opts) => {
      if (!listeners[type]) listeners[type] = [];
      listeners[type].push({ fn, opts });
    }),
    removeEventListener: vi.fn((type, fn) => {
      if (listeners[type]) {
        listeners[type] = listeners[type].filter(l => l.fn !== fn);
      }
    }),
    _listeners: listeners,
    _fire(type, event) {
      if (listeners[type]) {
        listeners[type].forEach(l => l.fn(event));
      }
    },
  };
}

describe('input', () => {
  describe('initKeyboardInput', () => {
    let handlers;
    let cleanup;
    let keydownListener;

    beforeAll(async () => {
      // Import once and capture the keydown listener
      const { initKeyboardInput } = await import('../js/input.js');

      handlers = {
        onDirection: vi.fn(),
        onSpace: vi.fn(),
        onEscape: vi.fn(),
        onUndo: vi.fn(),
      };

      // The setup.js document mock stores listeners in document._listeners
      // Get the last keydown listener registered (which is our handler)
      cleanup = initKeyboardInput(handlers);
      const kdListeners = document._listeners.keydown;
      keydownListener = kdListeners[kdListeners.length - 1];
    });

    afterAll(() => {
      if (cleanup) cleanup();
    });

    it('should call onDirection with UP for ArrowUp', () => {
      const e = fakeKeyboardEvent('ArrowUp');
      keydownListener(e);
      expect(handlers.onDirection).toHaveBeenCalledWith(Direction.UP);
      expect(e.preventDefault).toHaveBeenCalled();
    });

    it('should call onDirection with DOWN for ArrowDown', () => {
      handlers.onDirection.mockClear();
      keydownListener(fakeKeyboardEvent('ArrowDown'));
      expect(handlers.onDirection).toHaveBeenCalledWith(Direction.DOWN);
    });

    it('should call onDirection with LEFT for ArrowLeft', () => {
      handlers.onDirection.mockClear();
      keydownListener(fakeKeyboardEvent('ArrowLeft'));
      expect(handlers.onDirection).toHaveBeenCalledWith(Direction.LEFT);
    });

    it('should call onDirection with RIGHT for ArrowRight', () => {
      handlers.onDirection.mockClear();
      keydownListener(fakeKeyboardEvent('ArrowRight'));
      expect(handlers.onDirection).toHaveBeenCalledWith(Direction.RIGHT);
    });

    it('should map WASD keys to directions', () => {
      const tests = [
        { key: 'w', dir: Direction.UP },
        { key: 'W', dir: Direction.UP },
        { key: 's', dir: Direction.DOWN },
        { key: 'S', dir: Direction.DOWN },
        { key: 'a', dir: Direction.LEFT },
        { key: 'A', dir: Direction.LEFT },
        { key: 'd', dir: Direction.RIGHT },
        { key: 'D', dir: Direction.RIGHT },
      ];
      for (const { key, dir } of tests) {
        handlers.onDirection.mockClear();
        keydownListener(fakeKeyboardEvent(key));
        expect(handlers.onDirection).toHaveBeenCalledWith(dir);
      }
    });

    it('should call onSpace for space key', () => {
      keydownListener(fakeKeyboardEvent(' '));
      expect(handlers.onSpace).toHaveBeenCalled();
    });

    it('should call onEscape for Escape key', () => {
      keydownListener(fakeKeyboardEvent('Escape'));
      expect(handlers.onEscape).toHaveBeenCalled();
    });

    it('should call onUndo for Ctrl+Z', () => {
      keydownListener(fakeKeyboardEvent('z', { ctrlKey: true }));
      expect(handlers.onUndo).toHaveBeenCalled();
    });

    it('should call onUndo for Cmd+Z (metaKey)', () => {
      handlers.onUndo.mockClear();
      keydownListener(fakeKeyboardEvent('z', { metaKey: true }));
      expect(handlers.onUndo).toHaveBeenCalled();
    });

    it('should not call any handler for unrelated keys', () => {
      handlers.onDirection.mockClear();
      handlers.onSpace.mockClear();
      handlers.onEscape.mockClear();
      handlers.onUndo.mockClear();
      keydownListener(fakeKeyboardEvent('q'));
      expect(handlers.onDirection).not.toHaveBeenCalled();
      expect(handlers.onSpace).not.toHaveBeenCalled();
      expect(handlers.onEscape).not.toHaveBeenCalled();
      expect(handlers.onUndo).not.toHaveBeenCalled();
    });

    it('should return a cleanup function', () => {
      // cleanup was set in beforeAll
      expect(typeof cleanup).toBe('function');
    });
  });

  describe('initTouchSwipe', () => {
    let element;
    let handlers;

    beforeEach(() => {
      element = createMockElement();
      handlers = {
        onDirection: vi.fn(),
      };
    });

    it('should register touchstart and touchend listeners', async () => {
      const { initTouchSwipe } = await import('../js/input.js');
      initTouchSwipe(element, handlers);
      expect(element.addEventListener).toHaveBeenCalledTimes(2);
      expect(element.addEventListener).toHaveBeenCalledWith('touchstart', expect.any(Function), { passive: true });
      expect(element.addEventListener).toHaveBeenCalledWith('touchend', expect.any(Function), { passive: false });
    });

    it('should detect a right swipe', async () => {
      const { initTouchSwipe } = await import('../js/input.js');
      initTouchSwipe(element, handlers);

      element._fire('touchstart', { touches: [{ clientX: 100, clientY: 200 }] });
      element._fire('touchend', {
        changedTouches: [{ clientX: 200, clientY: 200 }],
        preventDefault: vi.fn(),
      });

      expect(handlers.onDirection).toHaveBeenCalledWith(Direction.RIGHT);
    });

    it('should detect a left swipe', async () => {
      const { initTouchSwipe } = await import('../js/input.js');
      initTouchSwipe(element, handlers);

      element._fire('touchstart', { touches: [{ clientX: 200, clientY: 200 }] });
      element._fire('touchend', {
        changedTouches: [{ clientX: 100, clientY: 200 }],
        preventDefault: vi.fn(),
      });

      expect(handlers.onDirection).toHaveBeenCalledWith(Direction.LEFT);
    });

    it('should detect a down swipe', async () => {
      const { initTouchSwipe } = await import('../js/input.js');
      initTouchSwipe(element, handlers);

      element._fire('touchstart', { touches: [{ clientX: 200, clientY: 100 }] });
      element._fire('touchend', {
        changedTouches: [{ clientX: 200, clientY: 250 }],
        preventDefault: vi.fn(),
      });

      expect(handlers.onDirection).toHaveBeenCalledWith(Direction.DOWN);
    });

    it('should detect an up swipe', async () => {
      const { initTouchSwipe } = await import('../js/input.js');
      initTouchSwipe(element, handlers);

      element._fire('touchstart', { touches: [{ clientX: 200, clientY: 250 }] });
      element._fire('touchend', {
        changedTouches: [{ clientX: 200, clientY: 100 }],
        preventDefault: vi.fn(),
      });

      expect(handlers.onDirection).toHaveBeenCalledWith(Direction.UP);
    });

    it('should not trigger for short swipes below threshold', async () => {
      const { initTouchSwipe } = await import('../js/input.js');
      initTouchSwipe(element, handlers);

      element._fire('touchstart', { touches: [{ clientX: 100, clientY: 200 }] });
      element._fire('touchend', {
        changedTouches: [{ clientX: 115, clientY: 200 }],
        preventDefault: vi.fn(),
      });

      expect(handlers.onDirection).not.toHaveBeenCalled();
    });
  });

  describe('initVirtualButtons', () => {
    let buttons;
    let handlers;

    beforeEach(() => {
      buttons = {
        up: createMockElement(),
        down: createMockElement(),
        left: createMockElement(),
        right: createMockElement(),
      };
      handlers = {
        onDirection: vi.fn(),
      };
    });

    it('should bind events to all four buttons', async () => {
      const { initVirtualButtons } = await import('../js/input.js');
      initVirtualButtons(buttons, handlers);
      for (const btn of Object.values(buttons)) {
        expect(btn.addEventListener).toHaveBeenCalledTimes(2); // touchstart + click
      }
    });

    it('should trigger onDirection with UP for up button click', async () => {
      const { initVirtualButtons } = await import('../js/input.js');
      initVirtualButtons(buttons, handlers);

      buttons.up._fire('click', { preventDefault: vi.fn() });
      expect(handlers.onDirection).toHaveBeenCalledWith(Direction.UP);
    });

    it('should trigger onDirection with DOWN for down button click', async () => {
      const { initVirtualButtons } = await import('../js/input.js');
      initVirtualButtons(buttons, handlers);

      buttons.down._fire('click', { preventDefault: vi.fn() });
      expect(handlers.onDirection).toHaveBeenCalledWith(Direction.DOWN);
    });

    it('should trigger onDirection with LEFT for left button click', async () => {
      const { initVirtualButtons } = await import('../js/input.js');
      initVirtualButtons(buttons, handlers);

      buttons.left._fire('click', { preventDefault: vi.fn() });
      expect(handlers.onDirection).toHaveBeenCalledWith(Direction.LEFT);
    });

    it('should trigger onDirection with RIGHT for right button click', async () => {
      const { initVirtualButtons } = await import('../js/input.js');
      initVirtualButtons(buttons, handlers);

      buttons.right._fire('click', { preventDefault: vi.fn() });
      expect(handlers.onDirection).toHaveBeenCalledWith(Direction.RIGHT);
    });

    it('should return a cleanup function', async () => {
      const { initVirtualButtons } = await import('../js/input.js');
      const cleanup = initVirtualButtons(buttons, handlers);
      expect(typeof cleanup).toBe('function');
    });
  });

  describe('initOverlayInput', () => {
    it('should bind click event and trigger callback', async () => {
      const { initOverlayInput } = await import('../js/input.js');
      const overlayBtn = createMockElement();
      const handlers = { onOverlayAction: vi.fn() };

      initOverlayInput(overlayBtn, handlers);
      expect(overlayBtn.addEventListener).toHaveBeenCalledWith('click', expect.any(Function));

      overlayBtn._fire('click', { preventDefault: vi.fn() });
      expect(handlers.onOverlayAction).toHaveBeenCalled();
    });
  });
});

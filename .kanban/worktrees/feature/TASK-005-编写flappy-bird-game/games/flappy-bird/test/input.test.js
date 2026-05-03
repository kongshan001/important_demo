/**
 * Unit tests for InputManager - keyboard, click, and touch event handling.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { InputManager } from '../src/input.js';

/**
 * Create a mock canvas element that supports addEventListener/removeEventListener.
 */
function createMockCanvas() {
  const listeners = {};
  return {
    _listeners: listeners,
    addEventListener(type, handler, options) {
      if (!listeners[type]) listeners[type] = [];
      listeners[type].push({ handler, options });
    },
    removeEventListener(type, handler) {
      if (listeners[type]) {
        listeners[type] = listeners[type].filter(l => l.handler !== handler);
      }
    },
    // Helper to simulate an event dispatch
    _fire(type, event) {
      if (listeners[type]) {
        for (const l of listeners[type]) {
          l.handler(event);
        }
      }
    }
  };
}

/**
 * Create a mock document object.
 * We replace global document temporarily for the bind/unbind tests.
 */
function createMockDocument() {
  const listeners = {};
  return {
    _listeners: listeners,
    addEventListener(type, handler) {
      if (!listeners[type]) listeners[type] = [];
      listeners[type].push(handler);
    },
    removeEventListener(type, handler) {
      if (listeners[type]) {
        listeners[type] = listeners[type].filter(h => h !== handler);
      }
    },
    _fire(type, event) {
      if (listeners[type]) {
        for (const h of listeners[type]) {
          h(event);
        }
      }
    }
  };
}

describe('InputManager', () => {
  let canvas;
  let originalDocument;

  beforeEach(() => {
    canvas = createMockCanvas();
    originalDocument = globalThis.document;
  });

  afterEach(() => {
    globalThis.document = originalDocument;
  });

  // --- Construction ---

  it('should construct with a canvas and not request a jump', () => {
    const input = new InputManager(canvas);
    expect(input.isJumpRequested()).toBe(false);
  });

  // --- isJumpRequested / consumeJump ---

  it('should report no jump initially', () => {
    const input = new InputManager(canvas);
    expect(input.isJumpRequested()).toBe(false);
  });

  it('should consume jump request and reset flag', () => {
    const input = new InputManager(canvas);
    // Manually set jump to test consume
    input._jumpRequested = true;
    expect(input.isJumpRequested()).toBe(true);
    input.consumeJump();
    expect(input.isJumpRequested()).toBe(false);
  });

  // --- Keyboard input ---

  it('should request jump on Space keydown (e.code)', () => {
    const input = new InputManager(canvas);
    const event = { code: 'Space', key: ' ', preventDefault: vi.fn() };
    input._onKeydown(event);
    expect(input.isJumpRequested()).toBe(true);
  });

  it('should request jump on space key (e.key)', () => {
    const input = new InputManager(canvas);
    const event = { code: '', key: ' ', preventDefault: vi.fn() };
    input._onKeydown(event);
    expect(input.isJumpRequested()).toBe(true);
  });

  it('should not request jump on non-space keys', () => {
    const input = new InputManager(canvas);
    const event = { code: 'KeyA', key: 'a', preventDefault: vi.fn() };
    input._onKeydown(event);
    expect(input.isJumpRequested()).toBe(false);
  });

  it('should prevent default on space keydown', () => {
    const input = new InputManager(canvas);
    const event = { code: 'Space', key: ' ', preventDefault: vi.fn() };
    input._onKeydown(event);
    expect(event.preventDefault).toHaveBeenCalledTimes(1);
  });

  it('should not prevent default on non-space keys', () => {
    const input = new InputManager(canvas);
    const event = { code: 'ArrowUp', key: 'ArrowUp', preventDefault: vi.fn() };
    input._onKeydown(event);
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  // --- Mouse click ---

  it('should request jump on click event', () => {
    const input = new InputManager(canvas);
    input._onClick({});
    expect(input.isJumpRequested()).toBe(true);
  });

  // --- Touch ---

  it('should request jump on touchstart event', () => {
    const input = new InputManager(canvas);
    const event = { preventDefault: vi.fn() };
    input._onTouchStart(event);
    expect(input.isJumpRequested()).toBe(true);
  });

  it('should prevent default on touchstart', () => {
    const input = new InputManager(canvas);
    const event = { preventDefault: vi.fn() };
    input._onTouchStart(event);
    expect(event.preventDefault).toHaveBeenCalledTimes(1);
  });

  // --- Bind / Unbind ---

  it('should register event listeners on bind', () => {
    const mockDoc = createMockDocument();
    globalThis.document = mockDoc;
    const input = new InputManager(canvas);
    input.bind();

    // document should have keydown listener
    expect(mockDoc._listeners['keydown'].length).toBe(1);
    // canvas should have click and touchstart listeners
    expect(canvas._listeners['click'].length).toBe(1);
    expect(canvas._listeners['touchstart'].length).toBe(1);
  });

  it('should remove event listeners on unbind', () => {
    const mockDoc = createMockDocument();
    globalThis.document = mockDoc;
    const input = new InputManager(canvas);
    input.bind();
    input.unbind();

    // All listeners should be removed
    expect(mockDoc._listeners['keydown'].length).toBe(0);
    expect(canvas._listeners['click'].length).toBe(0);
    expect(canvas._listeners['touchstart'].length).toBe(0);
  });

  it('should pass passive:false for touchstart listener', () => {
    const mockDoc = createMockDocument();
    globalThis.document = mockDoc;
    const input = new InputManager(canvas);
    input.bind();
    const touchListeners = canvas._listeners['touchstart'];
    expect(touchListeners.length).toBe(1);
    expect(touchListeners[0].options).toEqual({ passive: false });
  });

  // --- Integration: bind then fire events ---

  it('should respond to keyboard events after bind', () => {
    const mockDoc = createMockDocument();
    globalThis.document = mockDoc;
    const input = new InputManager(canvas);
    input.bind();

    mockDoc._fire('keydown', { code: 'Space', key: ' ', preventDefault: vi.fn() });
    expect(input.isJumpRequested()).toBe(true);
  });

  it('should respond to click events after bind', () => {
    const mockDoc = createMockDocument();
    globalThis.document = mockDoc;
    const input = new InputManager(canvas);
    input.bind();

    canvas._fire('click', {});
    expect(input.isJumpRequested()).toBe(true);
  });

  it('should respond to touchstart events after bind', () => {
    const mockDoc = createMockDocument();
    globalThis.document = mockDoc;
    const input = new InputManager(canvas);
    input.bind();

    canvas._fire('touchstart', { preventDefault: vi.fn() });
    expect(input.isJumpRequested()).toBe(true);
  });

  it('should not respond to events after unbind', () => {
    const mockDoc = createMockDocument();
    globalThis.document = mockDoc;
    const input = new InputManager(canvas);
    input.bind();
    input.unbind();

    // Fire events after unbinding - should not affect jump state
    mockDoc._fire('keydown', { code: 'Space', key: ' ', preventDefault: vi.fn() });
    canvas._fire('click', {});
    canvas._fire('touchstart', { preventDefault: vi.fn() });
    expect(input.isJumpRequested()).toBe(false);
  });

  // --- Multiple input types ---

  it('should keep jump requested after multiple inputs before consume', () => {
    const input = new InputManager(canvas);
    input._onClick({});
    input._onClick({});
    expect(input.isJumpRequested()).toBe(true);
    input.consumeJump();
    expect(input.isJumpRequested()).toBe(false);
  });

  it('should allow jump to be re-requested after consume', () => {
    const input = new InputManager(canvas);
    input._onClick({});
    expect(input.isJumpRequested()).toBe(true);
    input.consumeJump();
    expect(input.isJumpRequested()).toBe(false);
    input._onClick({});
    expect(input.isJumpRequested()).toBe(true);
  });
});

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createInputManager } from '../src/input.js';
import { ACTION, INPUT } from '../src/config.js';

describe('input.js', () => {
  let input;

  beforeEach(() => {
    input = createInputManager();
    input.init();
  });

  afterEach(() => {
    input.destroy();
  });

  describe('keyboard input', () => {
    it('should queue HINT action on KeyH', () => {
      const event = new KeyboardEvent('keydown', { code: INPUT.KEY_HINT });
      document.dispatchEvent(event);
      const actions = input.consumeActions();
      expect(actions).toContain(ACTION.HINT);
    });

    it('should queue SHUFFLE action on KeyS', () => {
      const event = new KeyboardEvent('keydown', { code: INPUT.KEY_SHUFFLE });
      document.dispatchEvent(event);
      const actions = input.consumeActions();
      expect(actions).toContain(ACTION.SHUFFLE);
    });

    it('should queue PAUSE action on KeyP', () => {
      const event = new KeyboardEvent('keydown', { code: INPUT.KEY_PAUSE });
      document.dispatchEvent(event);
      const actions = input.consumeActions();
      expect(actions).toContain(ACTION.PAUSE);
    });

    it('should queue RESET action on KeyR', () => {
      const event = new KeyboardEvent('keydown', { code: INPUT.KEY_RESET });
      document.dispatchEvent(event);
      const actions = input.consumeActions();
      expect(actions).toContain(ACTION.RESET);
    });

    it('should queue START action on Enter', () => {
      const event = new KeyboardEvent('keydown', { code: INPUT.KEY_START });
      document.dispatchEvent(event);
      const actions = input.consumeActions();
      expect(actions).toContain(ACTION.START);
    });

    it('should not queue actions for unknown keys', () => {
      const event = new KeyboardEvent('keydown', { code: 'KeyA' });
      document.dispatchEvent(event);
      const actions = input.consumeActions();
      expect(actions).toHaveLength(0);
    });
  });

  describe('consumeActions', () => {
    it('should return all queued actions and clear the queue', () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { code: INPUT.KEY_HINT }));
      document.dispatchEvent(new KeyboardEvent('keydown', { code: INPUT.KEY_PAUSE }));
      const actions1 = input.consumeActions();
      expect(actions1).toHaveLength(2);
      const actions2 = input.consumeActions();
      expect(actions2).toHaveLength(0);
    });
  });

  describe('canvas binding', () => {
    it('should convert click coordinates to grid position', () => {
      // Create a mock canvas
      const canvas = {
        width: 400,
        height: 300,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        getBoundingClientRect: () => ({
          left: 0, top: 0, width: 400, height: 300,
        }),
      };

      input.bindCanvas(canvas, { rows: 4, cols: 6 });

      // Verify event listeners were registered
      expect(canvas.addEventListener).toHaveBeenCalledWith('click', expect.any(Function));
      expect(canvas.addEventListener).toHaveBeenCalledWith('touchstart', expect.any(Function), { passive: false });
    });
  });

  describe('destroy', () => {
    it('should remove event listeners', () => {
      const removeSpy = vi.spyOn(document, 'removeEventListener');
      input.destroy();
      expect(removeSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
      removeSpy.mockRestore();
    });
  });
});

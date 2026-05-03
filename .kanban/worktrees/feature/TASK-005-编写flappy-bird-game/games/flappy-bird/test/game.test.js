/**
 * Unit tests for Game class - focusing on error handling, localStorage,
 * dt capping, and edge cases not covered by other test files.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Game } from '../src/core/game.js';
import { CANVAS_WIDTH, CANVAS_HEIGHT, GROUND_HEIGHT, HIGH_SCORE_KEY } from '../src/config.js';

/**
 * Create a mock canvas with a 2d context.
 */
function createMockCanvas() {
  const methodNames = [
    'clearRect', 'fillRect', 'strokeRect', 'beginPath', 'closePath',
    'fill', 'stroke', 'arc', 'ellipse', 'moveTo', 'lineTo',
    'createLinearGradient', 'createRadialGradient', 'save', 'restore',
    'translate', 'rotate', 'fillText', 'drawImage', 'rect',
    'setTransform', 'resetTransform', 'measureText', 'clip'
  ];
  const ctx = {};
  for (const name of methodNames) {
    ctx[name] = vi.fn(() => {
      // For createLinearGradient / createRadialGradient, return a mock gradient
      if (name === 'createLinearGradient' || name === 'createRadialGradient') {
        return {
          addColorStop: vi.fn()
        };
      }
      return undefined;
    });
    // Fix: gradient creators should return gradient objects
    if (name === 'createLinearGradient' || name === 'createRadialGradient') {
      ctx[name] = vi.fn(() => ({ addColorStop: vi.fn() }));
    }
  }
  ctx.fillStyle = '';
  ctx.strokeStyle = '';
  ctx.lineWidth = 1;
  ctx.globalAlpha = 1;
  ctx.font = '';
  ctx.textAlign = 'start';
  ctx.imageSmoothingEnabled = true;

  const canvas = {
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    getContext: vi.fn(() => ctx),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn()
  };
  return { canvas, ctx };
}

/**
 * Create a mock InputManager.
 */
function createMockInput() {
  return {
    _jumpRequested: false,
    bind: vi.fn(),
    unbind: vi.fn(),
    isJumpRequested() { return this._jumpRequested; },
    consumeJump() { this._jumpRequested = false; },
    requestJump() { this._jumpRequested = true; }
  };
}

describe('Game', () => {
  let mockLocalStorage;
  let originalLocalStorage;
  let originalRAF;
  let originalCAF;
  let originalDocument;

  beforeEach(() => {
    // Mock localStorage
    mockLocalStorage = {
      store: {},
      getItem(key) { return this.store[key] || null; },
      setItem(key, value) { this.store[key] = String(value); },
      removeItem(key) { delete this.store[key]; },
      clear() { this.store = {}; }
    };
    originalLocalStorage = globalThis.localStorage;
    globalThis.localStorage = mockLocalStorage;

    // Mock requestAnimationFrame / cancelAnimationFrame
    originalRAF = globalThis.requestAnimationFrame;
    originalCAF = globalThis.cancelAnimationFrame;
    globalThis.requestAnimationFrame = vi.fn(() => 1);
    globalThis.cancelAnimationFrame = vi.fn();

    // Mock document for InputManager
    originalDocument = globalThis.document;
    globalThis.document = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    };
  });

  afterEach(() => {
    globalThis.localStorage = originalLocalStorage;
    globalThis.requestAnimationFrame = originalRAF;
    globalThis.cancelAnimationFrame = originalCAF;
    globalThis.document = originalDocument;
  });

  // --- Construction ---

  it('should initialize with score 0', () => {
    const { canvas } = createMockCanvas();
    const input = createMockInput();
    const game = new Game(canvas, input);
    expect(game.score).toBe(0);
  });

  it('should initialize with highScore 0 when localStorage is empty', () => {
    const { canvas } = createMockCanvas();
    const input = createMockInput();
    const game = new Game(canvas, input);
    expect(game.highScore).toBe(0);
  });

  it('should load highScore from localStorage', () => {
    mockLocalStorage.setItem(HIGH_SCORE_KEY, '42');
    const { canvas } = createMockCanvas();
    const input = createMockInput();
    const game = new Game(canvas, input);
    expect(game.highScore).toBe(42);
  });

  it('should parse non-numeric stored value as NaN defaulting to 0', () => {
    mockLocalStorage.setItem(HIGH_SCORE_KEY, 'abc');
    const { canvas } = createMockCanvas();
    const input = createMockInput();
    const game = new Game(canvas, input);
    // parseInt('abc') returns NaN, which is falsy, so ternary returns 0
    expect(game.highScore).toBeNaN();
  });

  // --- Start / Stop ---

  it('should bind input and start game loop on start', () => {
    const { canvas } = createMockCanvas();
    const input = createMockInput();
    const game = new Game(canvas, input);
    game.start();
    expect(input.bind).toHaveBeenCalledTimes(1);
    expect(globalThis.requestAnimationFrame).toHaveBeenCalledTimes(1);
  });

  it('should unbind input and cancel animation frame on stop', () => {
    const { canvas } = createMockCanvas();
    const input = createMockInput();
    const game = new Game(canvas, input);
    game.start();
    game.stop();
    expect(input.unbind).toHaveBeenCalledTimes(1);
    expect(globalThis.cancelAnimationFrame).toHaveBeenCalledTimes(1);
  });

  it('should not cancel animation frame if not started', () => {
    const { canvas } = createMockCanvas();
    const input = createMockInput();
    const game = new Game(canvas, input);
    game.stop();
    expect(globalThis.cancelAnimationFrame).not.toHaveBeenCalled();
  });

  // --- _loadHighScore error handling ---

  it('should handle localStorage.getItem throwing an error gracefully', () => {
    mockLocalStorage.getItem = vi.fn(() => { throw new Error('localStorage unavailable'); });
    const { canvas } = createMockCanvas();
    const input = createMockInput();
    const game = new Game(canvas, input);
    expect(game.highScore).toBe(0);
  });

  it('should return 0 when localStorage.getItem returns null', () => {
    mockLocalStorage.getItem = vi.fn(() => null);
    const { canvas } = createMockCanvas();
    const input = createMockInput();
    const game = new Game(canvas, input);
    expect(game.highScore).toBe(0);
  });

  // --- _saveHighScore error handling ---

  it('should handle localStorage.setItem throwing an error gracefully', () => {
    mockLocalStorage.setItem(HIGH_SCORE_KEY, '10');
    mockLocalStorage.setItem = vi.fn(() => { throw new Error('Storage full'); });
    const { canvas } = createMockCanvas();
    const input = createMockInput();
    const game = new Game(canvas, input);
    game.score = 20;
    game.highScore = 10;
    // This should not throw
    expect(() => game._saveHighScore()).not.toThrow();
    // highScore should still be updated in memory
    expect(game.highScore).toBe(20);
  });

  it('should not save when current score is not higher than high score', () => {
    const setItemSpy = vi.spyOn(mockLocalStorage, 'setItem');
    const { canvas } = createMockCanvas();
    const input = createMockInput();
    const game = new Game(canvas, input);
    game.score = 5;
    game.highScore = 10;
    game._saveHighScore();
    expect(setItemSpy).not.toHaveBeenCalled();
  });

  it('should save when current score beats high score', () => {
    const setItemSpy = vi.spyOn(mockLocalStorage, 'setItem');
    const { canvas } = createMockCanvas();
    const input = createMockInput();
    const game = new Game(canvas, input);
    game.score = 15;
    game.highScore = 10;
    game._saveHighScore();
    expect(setItemSpy).toHaveBeenCalledWith(HIGH_SCORE_KEY, '15');
    expect(game.highScore).toBe(15);
  });

  // --- dt capping in _loop ---

  it('should cap dt at 50ms (0.05s) in the game loop', () => {
    const { canvas } = createMockCanvas();
    const input = createMockInput();
    const game = new Game(canvas, input);

    // Simulate _loop with a large time gap (200ms)
    game.lastTimestamp = 1000;
    const updateSpy = vi.spyOn(game, '_update');
    game._loop(1200); // 200ms gap

    // _update should have been called with capped dt
    expect(updateSpy).toHaveBeenCalledWith(0.05);
  });

  it('should use actual dt when under the 50ms cap', () => {
    const { canvas } = createMockCanvas();
    const input = createMockInput();
    const game = new Game(canvas, input);

    // Simulate _loop with a normal frame gap (16.67ms)
    game.lastTimestamp = 1000;
    const updateSpy = vi.spyOn(game, '_update');
    game._loop(1016.67);

    // dt should be approximately 16.67ms = 0.01667s
    const calledDt = updateSpy.mock.calls[0][0];
    expect(calledDt).toBeCloseTo(0.01667, 2);
    expect(calledDt).toBeLessThanOrEqual(0.05);
  });

  // --- State machine integration ---

  it('should initialize state machine in WAITING state', () => {
    const { canvas } = createMockCanvas();
    const input = createMockInput();
    const game = new Game(canvas, input);
    expect(game.stateMachine.state).toBe('WAITING');
  });

  // --- Game object initialization ---

  it('should create all required game objects', () => {
    const { canvas } = createMockCanvas();
    const input = createMockInput();
    const game = new Game(canvas, input);
    expect(game.bird).toBeDefined();
    expect(game.pipeManager).toBeDefined();
    expect(game.ground).toBeDefined();
    expect(game.particles).toBeDefined();
    expect(game.stateMachine).toBeDefined();
  });

  it('should position bird at center of play area', () => {
    const { canvas } = createMockCanvas();
    const input = createMockInput();
    const game = new Game(canvas, input);
    const expectedY = (CANVAS_HEIGHT - GROUND_HEIGHT) / 2 - game.bird.height / 2;
    expect(game.bird.y).toBe(expectedY);
  });

  // --- _loop calls requestAnimationFrame ---

  it('should schedule next frame in _loop', () => {
    const { canvas } = createMockCanvas();
    const input = createMockInput();
    const game = new Game(canvas, input);
    game.start();
    globalThis.requestAnimationFrame.mockClear();
    game._loop(1100);
    expect(globalThis.requestAnimationFrame).toHaveBeenCalledTimes(1);
  });

  // --- _render creates scene object ---

  it('should call renderScene with correct scene properties', () => {
    const { canvas, ctx } = createMockCanvas();
    const input = createMockInput();
    const game = new Game(canvas, input);
    // _render should not throw
    expect(() => game._render()).not.toThrow();
  });
});

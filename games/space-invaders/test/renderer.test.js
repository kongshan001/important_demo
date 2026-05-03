/**
 * @fileoverview Tests for Canvas renderer.
 */

import { describe, it, expect, vi } from 'vitest';
import { createRenderer } from '../src/renderer.js';
import { CANVAS_WIDTH, CANVAS_HEIGHT, SHIELD_BLOCK_SIZE, GameState } from '../src/config.js';

/**
 * Create a mock canvas for testing.
 */
function createMockCanvas() {
  const fillRectCalls = [];
  const beginPathCalls = [];
  let fillStyle = '';

  return {
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    getContext: () => ({
      fillStyle,
      set fillStyle(v) { fillStyle = v; },
      get fillStyle() { return fillStyle; },
      fillRect: (...args) => fillRectCalls.push(args),
      fill: () => {},
      beginPath: () => beginPathCalls.push('begin'),
      closePath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      ellipse: () => {},
      arc: () => {},
      fillText: () => {},
      stroke: () => {},
      globalAlpha: 1,
      font: '',
      textAlign: '',
      textBaseline: '',
    }),
    _fillRectCalls: fillRectCalls,
    _beginPathCalls: beginPathCalls,
  };
}

describe('renderer', () => {
  it('should create a renderer with mock canvas', () => {
    const canvas = createMockCanvas();
    const renderer = createRenderer(canvas);
    expect(renderer).toBeDefined();
    expect(typeof renderer.render).toBe('function');
    expect(typeof renderer.clear).toBe('function');
  });

  it('should clear canvas without error', () => {
    const canvas = createMockCanvas();
    const renderer = createRenderer(canvas);
    expect(() => renderer.clear()).not.toThrow();
  });

  it('should render a full snapshot without error', () => {
    const canvas = createMockCanvas();
    const renderer = createRenderer(canvas);
    const snapshot = {
      state: GameState.PLAYING,
      player: { x: 200, y: 500, width: 36, height: 24 },
      formation: { aliens: [
        { alive: true, x: 50, y: 60, width: 28, height: 18, type: { score: 20, color: '#33ff99', width: 28, height: 18 } },
      ] },
      formationOffsetX: 0,
      shields: [{ x: 50, y: 400, blocks: [[1, 1], [1, 1]] }],
      playerBullets: [{ x: 200, y: 480, width: 3, height: 10 }],
      alienBullets: [{ x: 100, y: 300, width: 3, height: 10 }],
      ufo: { x: 100, y: 30, width: 36, height: 16, direction: 1, score: 150 },
      score: 100,
      highScore: 500,
      lives: 3,
      level: 1,
      invincibleTimer: 0,
      animFrame: 0,
    };
    expect(() => renderer.render(snapshot, [])).not.toThrow();
  });

  it('should render READY overlay', () => {
    const canvas = createMockCanvas();
    const renderer = createRenderer(canvas);
    const snapshot = {
      state: GameState.READY,
      player: { x: 200, y: 500, width: 36, height: 24 },
      formation: { aliens: [] },
      formationOffsetX: 0,
      shields: [],
      playerBullets: [],
      alienBullets: [],
      ufo: null,
      score: 0,
      highScore: 0,
      lives: 3,
      level: 1,
      invincibleTimer: 0,
      animFrame: 0,
    };
    expect(() => renderer.render(snapshot, [])).not.toThrow();
  });

  it('should render GAME_OVER overlay', () => {
    const canvas = createMockCanvas();
    const renderer = createRenderer(canvas);
    const snapshot = {
      state: GameState.GAME_OVER,
      player: { x: 200, y: 500, width: 36, height: 24 },
      formation: { aliens: [] },
      formationOffsetX: 0,
      shields: [],
      playerBullets: [],
      alienBullets: [],
      ufo: null,
      score: 500,
      highScore: 500,
      lives: 0,
      level: 2,
      invincibleTimer: 0,
      animFrame: 0,
    };
    expect(() => renderer.render(snapshot, [])).not.toThrow();
  });

  it('should render PAUSED overlay', () => {
    const canvas = createMockCanvas();
    const renderer = createRenderer(canvas);
    const snapshot = {
      state: GameState.PAUSED,
      player: { x: 200, y: 500, width: 36, height: 24 },
      formation: { aliens: [] },
      formationOffsetX: 0,
      shields: [],
      playerBullets: [],
      alienBullets: [],
      ufo: null,
      score: 100,
      highScore: 500,
      lives: 3,
      level: 1,
      invincibleTimer: 0,
      animFrame: 0,
    };
    expect(() => renderer.render(snapshot, [])).not.toThrow();
  });

  it('should draw shields', () => {
    const canvas = createMockCanvas();
    const renderer = createRenderer(canvas);
    renderer.clear();
    renderer.drawShields([{ x: 50, y: 400, blocks: [[1, 0], [0, 1]] }]);
    // Should have background fillRect + shield fillRect calls
    expect(canvas._fillRectCalls.length).toBeGreaterThan(0);
  });

  it('should draw invincible player (blink)', () => {
    const canvas = createMockCanvas();
    const renderer = createRenderer(canvas);
    const player = { x: 200, y: 500, width: 36, height: 24 };
    // With invincible timer > 0 and even blink phase
    expect(() => renderer.drawPlayer(player, true, 300)).not.toThrow();
  });
});

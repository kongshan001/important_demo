/**
 * @fileoverview Tests for the Canvas renderer.
 * Uses a mock canvas context to verify drawing calls.
 */
import { describe, it, expect, beforeEach } from 'vitest';

// We test the renderer by creating it with a mock canvas.
// Since renderer imports RENDER from config which has no DOM deps, this should work.

import { RENDER } from '../src/config.js';

/** Create a mock canvas with tracking context */
function createMockCanvas(width = 400, height = 400) {
  const calls = [];
  const mockCtx = {
    fillRect: (...args) => calls.push({ method: 'fillRect', args }),
    strokeRect: (...args) => calls.push({ method: 'strokeRect', args }),
    fillText: (...args) => calls.push({ method: 'fillText', args }),
    beginPath: () => calls.push({ method: 'beginPath', args: [] }),
    arc: (...args) => calls.push({ method: 'arc', args }),
    fill: () => calls.push({ method: 'fill', args: [] }),
    stroke: () => calls.push({ method: 'stroke', args: [] }),
    moveTo: (...args) => calls.push({ method: 'moveTo', args }),
    lineTo: (...args) => calls.push({ method: 'lineTo', args }),
    set fillStyle(val) { calls.push({ method: 'fillStyle', args: [val] }); },
    set strokeStyle(val) { calls.push({ method: 'strokeStyle', args: [val] }); },
    set lineWidth(val) { calls.push({ method: 'lineWidth', args: [val] }); },
    set font(val) { calls.push({ method: 'font', args: [val] }); },
    set textAlign(val) { calls.push({ method: 'textAlign', args: [val] }); },
    set globalAlpha(val) { calls.push({ method: 'globalAlpha', args: [val] }); },
    get fillStyle() { return '#000'; },
    get strokeStyle() { return '#000'; },
    get lineWidth() { return 1; },
    get font() { return ''; },
    get textAlign() { return 'left'; },
    get globalAlpha() { return 1; },
  };

  const canvas = {
    width,
    height,
    getContext: () => mockCtx,
  };

  return { canvas, calls, mockCtx };
}

describe('createRenderer', () => {
  let renderer;
  let calls;

  beforeEach(async () => {
    const { createRenderer } = await import('../src/renderer.js');
    const mock = createMockCanvas();
    calls = mock.calls;
    renderer = createRenderer(mock.canvas);
  });

  it('should have all required methods', () => {
    expect(renderer).toHaveProperty('draw');
    expect(renderer).toHaveProperty('drawLevelSelect');
    expect(renderer).toHaveProperty('drawPauseOverlay');
    expect(renderer).toHaveProperty('drawLevelCompleteOverlay');
    expect(renderer).toHaveProperty('resize');
    expect(renderer).toHaveProperty('getCanvasSize');
    expect(renderer).toHaveProperty('clear');
    expect(renderer).toHaveProperty('startFadeOut');
    expect(renderer).toHaveProperty('startFadeIn');
    expect(renderer).toHaveProperty('isFading');
  });

  it('should return canvas size', () => {
    const size = renderer.getCanvasSize();
    expect(size).toHaveProperty('width');
    expect(size).toHaveProperty('height');
  });

  it('should resize canvas', () => {
    renderer.resize(8, 6);
    const size = renderer.getCanvasSize();
    expect(size.width).toBe(8 * RENDER.CELL_SIZE + RENDER.CANVAS_PADDING * 2);
    expect(size.height).toBe(6 * RENDER.CELL_SIZE + RENDER.CANVAS_PADDING * 2);
  });

  it('should draw without errors', () => {
    const snapshot = {
      gameState: {
        walls: new Set(['0,0', '1,0', '2,0', '0,1', '2,1', '0,2', '1,2', '2,2']),
        targets: new Set(),
        boxPositions: [],
        playerPos: { x: 1, y: 1 },
        width: 3,
        height: 3,
        moves: 0,
      },
      levelIndex: 0,
      levelName: 'Test',
      stateName: 'PLAYING',
      bestScore: null,
    };

    expect(() => renderer.draw(snapshot, {}, [], 16)).not.toThrow();
  });

  it('should handle null snapshot', () => {
    expect(() => renderer.draw(null, {}, [], 16)).not.toThrow();
  });

  it('should draw level select without errors', () => {
    const levels = [
      { id: 1, name: 'Level 1', unlocked: true, best: 10 },
      { id: 2, name: 'Level 2', unlocked: false, best: null },
    ];
    expect(() => renderer.drawLevelSelect(levels)).not.toThrow();
  });

  it('should draw pause overlay without errors', () => {
    expect(() => renderer.drawPauseOverlay()).not.toThrow();
  });

  it('should draw level complete overlay without errors', () => {
    expect(() => renderer.drawLevelCompleteOverlay(42, 30)).not.toThrow();
  });

  it('should clear the canvas', () => {
    expect(() => renderer.clear()).not.toThrow();
  });

  it('should support fade transitions', () => {
    expect(renderer.isFading()).toBe(false);

    let callbackFired = false;
    renderer.startFadeOut(() => { callbackFired = true; });
    expect(renderer.isFading()).toBe(true);

    // Simulate enough frames to complete the fade-out
    const snapshot = {
      gameState: {
        walls: new Set(['0,0']),
        targets: new Set(),
        boxPositions: [],
        playerPos: { x: 1, y: 1 },
        width: 3,
        height: 3,
        moves: 0,
      },
      levelIndex: 0,
      levelName: 'Test',
      stateName: 'PLAYING',
      bestScore: null,
    };

    // Run multiple frames to complete fade-out and start fade-in
    for (let i = 0; i < 20; i++) {
      renderer.draw(snapshot, {}, [], 50);
    }

    // Callback should have fired during fade-out -> fade-in transition
    expect(callbackFired).toBe(true);
  });
});

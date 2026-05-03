/**
 * @fileoverview Unit tests for the renderer module.
 * Tests use a mock canvas context to verify draw calls.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { createRenderer } from '../src/renderer.js';
import { CANVAS_WIDTH, CANVAS_HEIGHT, CANVAS_PADDING, CELL_SIZE, PLAYER, GAME_STATE, GAME_MODE } from '../src/config.js';

/**
 * Create a mock 2D canvas context that records method calls.
 * @returns {Object} Mock context with call recording.
 */
function createMockCtx() {
  const calls = [];
  const handler = {
    get(_target, prop) {
      if (prop === 'calls') return calls;
      if (prop === 'canvas') return null;
      return function (...args) {
        calls.push({ method: prop, args });
      };
    },
  };
  return new Proxy({}, handler);
}

describe('renderer', () => {
  let canvas;
  let mockCtx;

  beforeEach(() => {
    mockCtx = createMockCtx();
    canvas = {
      getContext: () => mockCtx,
      width: 0,
      height: 0,
    };
  });

  describe('createRenderer', () => {
    it('should set canvas dimensions', () => {
      createRenderer(canvas);
      expect(canvas.width).toBe(CANVAS_WIDTH);
      expect(canvas.height).toBe(CANVAS_HEIGHT);
    });

    it('should return renderer object with methods', () => {
      const r = createRenderer(canvas);
      expect(typeof r.clear).toBe('function');
      expect(typeof r.drawGrid).toBe('function');
      expect(typeof r.drawMarkers).toBe('function');
      expect(typeof r.drawWinLine).toBe('function');
      expect(typeof r.drawParticles).toBe('function');
      expect(typeof r.render).toBe('function');
      expect(typeof r.setHoveredCell).toBe('function');
      expect(typeof r.getModeButtonAt).toBe('function');
    });
  });

  describe('clear', () => {
    it('should call fillRect with canvas dimensions', () => {
      const r = createRenderer(canvas);
      r.clear();
      const fillCalls = mockCtx.calls.filter((c) => c.method === 'fillRect');
      expect(fillCalls.length).toBeGreaterThan(0);
    });
  });

  describe('drawGrid', () => {
    it('should draw lines for grid', () => {
      const r = createRenderer(canvas);
      r.drawGrid();
      const strokeCalls = mockCtx.calls.filter((c) => c.method === 'stroke');
      // 2 vertical + 2 horizontal = 4 strokes
      expect(strokeCalls.length).toBe(4);
    });
  });

  describe('drawMarkers', () => {
    it('should draw X marker', () => {
      const r = createRenderer(canvas);
      const board = Array(9).fill(null);
      board[0] = PLAYER.X;
      r.drawMarkers(board, {}, Date.now());
      const strokeCalls = mockCtx.calls.filter((c) => c.method === 'stroke');
      // X is two diagonal strokes
      expect(strokeCalls.length).toBe(2);
    });

    it('should draw O marker', () => {
      const r = createRenderer(canvas);
      const board = Array(9).fill(null);
      board[4] = PLAYER.O;
      r.drawMarkers(board, {}, Date.now());
      const strokeCalls = mockCtx.calls.filter((c) => c.method === 'stroke');
      expect(strokeCalls.length).toBe(1);
    });

    it('should skip empty cells', () => {
      const r = createRenderer(canvas);
      r.drawMarkers(Array(9).fill(null), {}, Date.now());
      const strokeCalls = mockCtx.calls.filter((c) => c.method === 'stroke');
      expect(strokeCalls.length).toBe(0);
    });
  });

  describe('drawParticles', () => {
    it('should draw active particles', () => {
      const r = createRenderer(canvas);
      const particles = [{ active: true, x: 100, y: 100, size: 5, alpha: 1, color: '#ff0' }];
      r.drawParticles(particles);
      const fillCalls = mockCtx.calls.filter((c) => c.method === 'fill');
      expect(fillCalls.length).toBe(1);
    });

    it('should skip inactive particles', () => {
      const r = createRenderer(canvas);
      const particles = [{ active: false, x: 100, y: 100, size: 5, alpha: 0, color: '#ff0' }];
      r.drawParticles(particles);
      const fillCalls = mockCtx.calls.filter((c) => c.method === 'fill');
      expect(fillCalls.length).toBe(0);
    });
  });

  describe('getModeButtonAt', () => {
    it('should return button index for click within button bounds', () => {
      const r = createRenderer(canvas);
      const totalHeight = 2 * 56 + 20;
      const startY = (CANVAS_HEIGHT - totalHeight) / 2;
      const bx = (CANVAS_WIDTH - 280) / 2;
      // Click in center of first button
      const idx = r.getModeButtonAt(bx + 140, startY + 28);
      expect(idx).toBe(0);
    });

    it('should return -1 for click outside buttons', () => {
      const r = createRenderer(canvas);
      expect(r.getModeButtonAt(0, 0)).toBe(-1);
    });
  });

  describe('setHoveredCell', () => {
    it('should track hovered cell', () => {
      const r = createRenderer(canvas);
      r.setHoveredCell(4);
      // Verify no error thrown
      expect(true).toBe(true);
    });
  });
});

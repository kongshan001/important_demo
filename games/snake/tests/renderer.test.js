/**
 * Renderer Unit Tests
 *
 * Tests the renderer module using a mock canvas context
 * to verify correct drawing calls without DOM dependency.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRenderer } from '../js/renderer.js';
import { CELL_SIZE, COLS, ROWS, CANVAS_WIDTH, CANVAS_HEIGHT, THEME } from '../js/config.js';

/**
 * Create a mock 2D canvas context that records all drawing calls.
 */
function createMockCtx() {
  const calls = [];

  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    shadowColor: '',
    shadowBlur: 0,

    fillRect(x, y, w, h) {
      calls.push({ method: 'fillRect', args: [x, y, w, h], fillStyle: ctx.fillStyle });
    },

    strokeRect(x, y, w, h) {
      calls.push({ method: 'strokeRect', args: [x, y, w, h], strokeStyle: ctx.strokeStyle });
    },

    beginPath() {
      calls.push({ method: 'beginPath' });
    },

    moveTo(x, y) {
      calls.push({ method: 'moveTo', args: [x, y] });
    },

    lineTo(x, y) {
      calls.push({ method: 'lineTo', args: [x, y] });
    },

    stroke() {
      calls.push({ method: 'stroke' });
    },

    fill() {
      calls.push({ method: 'fill', fillStyle: ctx.fillStyle });
    },

    arc(cx, cy, r, startAngle, endAngle) {
      calls.push({ method: 'arc', args: [cx, cy, r, startAngle, endAngle] });
    },

    arcTo(x1, y1, x2, y2, r) {
      calls.push({ method: 'arcTo', args: [x1, y1, x2, y2, r] });
    },

    closePath() {
      calls.push({ method: 'closePath' });
    },

    save() {
      calls.push({ method: 'save' });
    },

    restore() {
      calls.push({ method: 'restore' });
    },

    _calls: calls,
  };

  return ctx;
}

/**
 * Create a mock canvas element with the given mock context.
 */
function createMockCanvas(mockCtx) {
  return {
    getContext(type) {
      if (type === '2d') return mockCtx;
      return null;
    },
  };
}

describe('createRenderer', () => {
  let mockCtx;
  let canvas;
  let renderer;

  beforeEach(() => {
    mockCtx = createMockCtx();
    canvas = createMockCanvas(mockCtx);
    renderer = createRenderer(canvas);
  });

  describe('drawBackground', () => {
    it('fills the entire canvas with the background theme color', () => {
      renderer.drawBackground();

      const fillCalls = mockCtx._calls.filter(c => c.method === 'fillRect');
      // The first fillRect should be the background covering the full canvas
      const bgCall = fillCalls[0];
      expect(bgCall).toBeDefined();
      expect(bgCall.args).toEqual([0, 0, CANVAS_WIDTH, CANVAS_HEIGHT]);
      expect(bgCall.fillStyle).toBe(THEME.background);
    });

    it('draws grid lines for each column', () => {
      renderer.drawBackground();

      // Count stroke calls (each grid line triggers beginPath + moveTo + lineTo + stroke)
      const strokeCalls = mockCtx._calls.filter(c => c.method === 'stroke');
      // COLS+1 vertical + ROWS+1 horizontal = total grid lines
      expect(strokeCalls.length).toBe(COLS + 1 + ROWS + 1);
    });

    it('uses the gridLine theme color for grid lines', () => {
      renderer.drawBackground();

      expect(mockCtx.strokeStyle).toBe(THEME.gridLine);
    });
  });

  describe('drawSnake', () => {
    it('draws a segment for each snake body part', () => {
      const segments = [
        { x: 5, y: 5 },
        { x: 4, y: 5 },
        { x: 3, y: 5 },
      ];

      renderer.drawSnake(segments, 'RIGHT');

      const fillCalls = mockCtx._calls.filter(c => c.method === 'fill');
      // 3 body segments + 2 eye circles = 5 fills
      expect(fillCalls.length).toBe(5);
    });

    it('uses the snakeHead theme color for the head segment (index 0)', () => {
      const segments = [{ x: 5, y: 5 }, { x: 4, y: 5 }];

      renderer.drawSnake(segments, 'RIGHT');

      // The first fill should use snakeHead color
      // Segments are drawn from tail to head (reverse order in drawSnake),
      // so the head is drawn last among segments, then eyes.
      // The head segment fill uses THEME.snakeHead
      const headFill = mockCtx._calls.find(c =>
        c.method === 'fill' && c.fillStyle === THEME.snakeHead
      );
      expect(headFill).toBeDefined();
    });

    it('uses the snakeBody theme color function for body segments', () => {
      const segments = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];

      renderer.drawSnake(segments, 'RIGHT');

      // Body segments (index > 0) use THEME.snakeBody
      // Verify that fillStyle was set to a color produced by snakeBody
      const bodyColor = THEME.snakeBody(1, 3);
      const bodyFill = mockCtx._calls.find(c =>
        c.method === 'fill' && c.fillStyle === bodyColor
      );
      expect(bodyFill).toBeDefined();
    });

    it('draws eyes on the head segment', () => {
      const segments = [{ x: 5, y: 5 }];

      renderer.drawSnake(segments, 'RIGHT');

      const arcCalls = mockCtx._calls.filter(c => c.method === 'arc');
      // Two eyes = two arc calls
      expect(arcCalls.length).toBe(2);
    });

    it('uses the eye theme color for eyes', () => {
      const segments = [{ x: 5, y: 5 }];

      renderer.drawSnake(segments, 'RIGHT');

      const eyeFill = mockCtx._calls.find(c =>
        c.method === 'fill' && c.fillStyle === THEME.eye
      );
      expect(eyeFill).toBeDefined();
    });

    it('handles an empty segments array gracefully', () => {
      expect(() => renderer.drawSnake([], 'RIGHT')).not.toThrow();
    });
  });

  describe('drawFood', () => {
    it('draws a food circle at the correct position', () => {
      const foodPos = { x: 7, y: 3 };

      renderer.drawFood(foodPos);

      const arcCalls = mockCtx._calls.filter(c => c.method === 'arc');
      // Main food circle + highlight circle = 2 arcs
      expect(arcCalls.length).toBeGreaterThanOrEqual(2);

      // First arc should be centered on the food cell
      const expectedCx = foodPos.x * CELL_SIZE + CELL_SIZE / 2;
      const expectedCy = foodPos.y * CELL_SIZE + CELL_SIZE / 2;
      expect(arcCalls[0].args[0]).toBe(expectedCx);
      expect(arcCalls[0].args[1]).toBe(expectedCy);
    });

    it('uses the food theme color for the main circle', () => {
      const foodPos = { x: 5, y: 5 };

      renderer.drawFood(foodPos);

      const foodFill = mockCtx._calls.find(c =>
        c.method === 'fill' && c.fillStyle === THEME.food
      );
      expect(foodFill).toBeDefined();
    });

    it('applies a glow effect using shadowBlur and foodGlow color', () => {
      const foodPos = { x: 5, y: 5 };

      renderer.drawFood(foodPos);

      const saveCall = mockCtx._calls.find(c => c.method === 'save');
      const restoreCall = mockCtx._calls.find(c => c.method === 'restore');
      expect(saveCall).toBeDefined();
      expect(restoreCall).toBeDefined();

      // After save, shadowColor should be set to foodGlow
      expect(mockCtx.shadowColor).toBe(THEME.foodGlow);
      expect(mockCtx.shadowBlur).toBe(8);
    });
  });

  describe('render', () => {
    it('invokes drawing operations in the correct sequence', () => {
      const segments = [{ x: 5, y: 5 }, { x: 4, y: 5 }];
      const direction = 'RIGHT';
      const foodPos = { x: 10, y: 10 };

      // Clear previous calls
      mockCtx._calls.length = 0;

      renderer.render(segments, direction, foodPos);

      // Verify all three drawing phases occurred:
      // 1. Background: fillRect covering full canvas
      // 2. Food: arc calls for food circles
      // 3. Snake: fill calls for segments and eyes

      const fillRectCalls = mockCtx._calls.filter(c => c.method === 'fillRect');
      const arcCalls = mockCtx._calls.filter(c => c.method === 'arc');
      const fillCalls = mockCtx._calls.filter(c => c.method === 'fill');

      // Background should be the first fillRect
      expect(fillRectCalls.length).toBeGreaterThan(0);
      expect(fillRectCalls[0].args).toEqual([0, 0, CANVAS_WIDTH, CANVAS_HEIGHT]);

      // Food should have arc calls (main circle + highlight)
      expect(arcCalls.length).toBeGreaterThanOrEqual(2);

      // Snake should have fill calls (segments + eyes)
      expect(fillCalls.length).toBeGreaterThan(0);
    });

    it('produces the same output as calling individual methods separately', () => {
      const segments = [{ x: 5, y: 5 }, { x: 4, y: 5 }];
      const direction = 'RIGHT';
      const foodPos = { x: 10, y: 10 };

      // Call render
      mockCtx._calls.length = 0;
      renderer.render(segments, direction, foodPos);
      const renderCalls = mockCtx._calls.map(c => c.method);

      // Call individual methods
      mockCtx._calls.length = 0;
      renderer.drawBackground();
      renderer.drawFood(foodPos);
      renderer.drawSnake(segments, direction);
      const individualCalls = mockCtx._calls.map(c => c.method);

      // The sequence of method calls should be identical
      expect(renderCalls).toEqual(individualCalls);
    });
  });

  describe('return value', () => {
    it('returns an object with drawBackground, drawSnake, drawFood, and render methods', () => {
      expect(typeof renderer.drawBackground).toBe('function');
      expect(typeof renderer.drawSnake).toBe('function');
      expect(typeof renderer.drawFood).toBe('function');
      expect(typeof renderer.render).toBe('function');
    });
  });
});

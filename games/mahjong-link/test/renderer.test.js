import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRenderer } from '../src/renderer.js';
import { GAME_STATE, RENDER, THEME } from '../src/config.js';

function createMockCanvas() {
  const canvas = { width: 400, height: 300 };
  const ctx = {
    fillRect: vi.fn(),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    font: '',
    textAlign: '',
    textBaseline: '',
    globalAlpha: 1,
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    arc: vi.fn(),
    fillText: vi.fn(),
    getContext: vi.fn(() => ctx),
  };
  canvas.getContext = vi.fn(() => ctx);
  return { canvas, ctx };
}

describe('renderer.js', () => {
  let renderer;
  let mockCanvas;
  let ctx;

  beforeEach(() => {
    const mock = createMockCanvas();
    mockCanvas = mock.canvas;
    ctx = mock.ctx;
    renderer = createRenderer(mockCanvas);
  });

  describe('createRenderer', () => {
    it('should create a renderer with draw and resize methods', () => {
      expect(typeof renderer.draw).toBe('function');
      expect(typeof renderer.resize).toBe('function');
    });
  });

  describe('resize', () => {
    it('should set canvas width and height based on grid dimensions', () => {
      renderer.resize(6, 4);
      const expectedWidth = RENDER.BORDER_PADDING * 2 + 6 * (RENDER.TILE_SIZE + RENDER.TILE_GAP) - RENDER.TILE_GAP;
      const expectedHeight = RENDER.BORDER_PADDING * 2 + 4 * (RENDER.TILE_SIZE + RENDER.TILE_GAP) - RENDER.TILE_GAP;
      expect(mockCanvas.width).toBe(expectedWidth);
      expect(mockCanvas.height).toBe(expectedHeight);
    });
  });

  describe('draw', () => {
    it('should draw overlay for READY state with null snapshot', () => {
      renderer.draw(null, GAME_STATE.READY, null, 16);
      // Should have called fillRect for background and fillText for title
      expect(ctx.fillRect).toHaveBeenCalled();
      expect(ctx.fillText).toHaveBeenCalled();
    });

    it('should draw tiles for a playing snapshot', () => {
      const snapshot = {
        grid: [[1, 0], [0, 1]],
        rows: 2,
        cols: 2,
        selected: null,
        hintHighlight: null,
        matchedPath: null,
        removingTiles: null,
        level: 1,
        score: 0,
        timeLeft: 60,
        combo: 0,
        hintsLeft: 3,
        shufflesLeft: 2,
        gameState: GAME_STATE.PLAYING,
        message: null,
        timeBonus: 0,
        patternCount: 1,
      };
      renderer.resize(2, 2);
      renderer.draw(snapshot, GAME_STATE.PLAYING, null, 16);
      // Should draw the background and tiles
      expect(ctx.fillRect).toHaveBeenCalled();
    });

    it('should draw selection highlight when tile is selected', () => {
      const snapshot = {
        grid: [[1, 0], [0, 1]],
        rows: 2,
        cols: 2,
        selected: { row: 0, col: 0 },
        hintHighlight: null,
        matchedPath: null,
        removingTiles: null,
        level: 1,
        score: 0,
        timeLeft: 60,
        combo: 0,
        hintsLeft: 3,
        shufflesLeft: 2,
        gameState: GAME_STATE.PLAYING,
        message: null,
        timeBonus: 0,
        patternCount: 1,
      };
      renderer.resize(2, 2);
      renderer.draw(snapshot, GAME_STATE.PLAYING, null, 16);
      expect(ctx.stroke).toHaveBeenCalled();
    });

    it('should draw pause overlay', () => {
      const snapshot = {
        grid: [[1, 0], [0, 1]],
        rows: 2, cols: 2,
        selected: null, hintHighlight: null,
        matchedPath: null, removingTiles: null,
        level: 1, score: 0, timeLeft: 60, combo: 0,
        hintsLeft: 3, shufflesLeft: 2,
        gameState: GAME_STATE.PAUSED,
        message: null, timeBonus: 0, patternCount: 1,
      };
      renderer.resize(2, 2);
      renderer.draw(snapshot, GAME_STATE.PAUSED, null, 16);
      expect(ctx.fillText).toHaveBeenCalled();
    });
  });
});

/**
 * @fileoverview Unit tests for the input manager.
 */

import { describe, it, expect } from 'vitest';
import { pixelToCellIndex, mapKeyToAction, getCanvasCoords } from '../src/input.js';
import { CANVAS_PADDING, CELL_SIZE, KEY_ACTION, UI_TEXT } from '../src/config.js';

describe('input', () => {
  describe('pixelToCellIndex', () => {
    it('should map top-left cell center to index 0', () => {
      const px = CANVAS_PADDING + CELL_SIZE * 0.5;
      const py = CANVAS_PADDING + CELL_SIZE * 0.5;
      expect(pixelToCellIndex(px, py)).toBe(0);
    });

    it('should map center cell to index 4', () => {
      const px = CANVAS_PADDING + CELL_SIZE * 1.5;
      const py = CANVAS_PADDING + CELL_SIZE * 1.5;
      expect(pixelToCellIndex(px, py)).toBe(4);
    });

    it('should map bottom-right cell to index 8', () => {
      const px = CANVAS_PADDING + CELL_SIZE * 2.5;
      const py = CANVAS_PADDING + CELL_SIZE * 2.5;
      expect(pixelToCellIndex(px, py)).toBe(8);
    });

    it('should return -1 for coordinates outside the board', () => {
      expect(pixelToCellIndex(0, 0)).toBe(-1);
      expect(pixelToCellIndex(500, 500)).toBe(-1);
    });

    it('should return -1 for coordinates in padding area', () => {
      expect(pixelToCellIndex(CANVAS_PADDING - 1, CANVAS_PADDING - 1)).toBe(-1);
    });

    it('should map cell (0,1) to index 1', () => {
      const px = CANVAS_PADDING + CELL_SIZE * 1.5;
      const py = CANVAS_PADDING + CELL_SIZE * 0.5;
      expect(pixelToCellIndex(px, py)).toBe(1);
    });

    it('should map cell (2,0) to index 6', () => {
      const px = CANVAS_PADDING + CELL_SIZE * 0.5;
      const py = CANVAS_PADDING + CELL_SIZE * 2.5;
      expect(pixelToCellIndex(px, py)).toBe(6);
    });
  });

  describe('mapKeyToAction', () => {
    it('should map "r" to restart', () => {
      const event = { key: 'r' };
      expect(mapKeyToAction(event)).toBe('restart');
    });

    it('should map "R" to restart', () => {
      const event = { key: 'R' };
      expect(mapKeyToAction(event)).toBe('restart');
    });

    it('should map "u" to undo', () => {
      const event = { key: 'u' };
      expect(mapKeyToAction(event)).toBe('undo');
    });

    it('should map "Escape" to back', () => {
      const event = { key: 'Escape' };
      expect(mapKeyToAction(event)).toBe('back');
    });

    it('should map "c" to clearScore', () => {
      const event = { key: 'c' };
      expect(mapKeyToAction(event)).toBe('clearScore');
    });

    it('should return null for unknown keys', () => {
      const event = { key: 'z' };
      expect(mapKeyToAction(event)).toBeNull();
    });
  });

  describe('getCanvasCoords', () => {
    it('should convert client coordinates to canvas coordinates', () => {
      const canvas = {
        width: 480,
        height: 480,
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 480 }),
      };
      const event = { clientX: 100, clientY: 200 };
      const coords = getCanvasCoords(canvas, event);
      expect(coords.x).toBeCloseTo(100);
      expect(coords.y).toBeCloseTo(200);
    });

    it('should handle scaled canvas', () => {
      const canvas = {
        width: 480,
        height: 480,
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 240, height: 240 }),
      };
      const event = { clientX: 120, clientY: 120 };
      const coords = getCanvasCoords(canvas, event);
      expect(coords.x).toBeCloseTo(240);
      expect(coords.y).toBeCloseTo(240);
    });
  });
});

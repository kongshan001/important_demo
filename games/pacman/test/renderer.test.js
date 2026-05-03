/**
 * @fileoverview Tests for the Canvas renderer.
 * Uses a mock canvas context since we are in Node environment.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createRenderer } from '../src/renderer.js';
import { RENDER, GAME_STATE } from '../src/config.js';
import { parseMaze, getLevelMap } from '../src/core/maze.js';
import { createGame } from '../src/core/game.js';
import { createStateMachine } from '../src/state.js';

function createMockCanvas() {
  const calls = [];
  const mockCtx = {
    fillRect: (...args) => calls.push(['fillRect', ...args]),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    beginPath: () => calls.push(['beginPath']),
    arc: (...args) => calls.push(['arc', ...args]),
    arcTo: (...args) => calls.push(['arcTo', ...args]),
    moveTo: (...args) => calls.push(['moveTo', ...args]),
    lineTo: (...args) => calls.push(['lineTo', ...args]),
    fill: () => calls.push(['fill']),
    stroke: () => calls.push(['stroke']),
    closePath: () => calls.push(['closePath']),
    save: () => calls.push(['save']),
    restore: () => calls.push(['restore']),
    translate: (...args) => calls.push(['translate', ...args]),
    fillText: (...args) => calls.push(['fillText', ...args]),
    globalAlpha: 1,
    font: '',
    textAlign: '',
    textBaseline: '',
    _calls: calls,
  };

  const canvas = {
    width: 0,
    height: 0,
    getContext: () => mockCtx,
  };

  return { canvas, mockCtx };
}

describe('renderer', () => {
  let renderer;
  let mockCtx;

  beforeEach(() => {
    const mock = createMockCanvas();
    renderer = createRenderer(mock.canvas);
    mockCtx = mock.mockCtx;
  });

  describe('resize', () => {
    it('should set canvas dimensions', () => {
      const { canvas, mockCtx: ctx } = createMockCanvas();
      const r = createRenderer(canvas);
      r.resize(560, 520);
      expect(canvas.width).toBe(560);
      expect(canvas.height).toBe(520);
    });
  });

  describe('draw', () => {
    it('should not throw when drawing a valid snapshot', () => {
      const game = createGame();
      const sm = createStateMachine();
      game.setStateMachine(sm);
      game.start(1);
      const snap = game.getSnapshot();
      expect(() => renderer.draw(snap, 16)).not.toThrow();
    });

    it('should handle null state gracefully', () => {
      expect(() => renderer.draw({ state: null, maze: null }, 16)).not.toThrow();
    });

    it('should draw maze walls', () => {
      const game = createGame();
      const sm = createStateMachine();
      game.setStateMachine(sm);
      game.start(1);
      const snap = game.getSnapshot();
      renderer.draw(snap, 16);
      // Should have fillRect calls (clearing + walls)
      expect(mockCtx._calls.length).toBeGreaterThan(0);
    });

    it('should draw READY overlay', () => {
      const game = createGame();
      const sm = createStateMachine();
      game.setStateMachine(sm);
      game.start(1);
      const snap = game.getSnapshot();
      renderer.draw(snap, 16);
      // Should have fillText for READY text
      const textCalls = mockCtx._calls.filter((c) => c[0] === 'fillText');
      expect(textCalls.length).toBeGreaterThan(0);
    });
  });
});

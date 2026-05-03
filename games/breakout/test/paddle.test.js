/**
 * paddle.test.js - Tests for Paddle class and helpers
 */

import { describe, it, expect } from 'vitest';
import { Paddle, clampPaddleX } from '../src/core/paddle.js';

describe('Paddle', () => {
  const CANVAS_W = 800;

  it('create factory places paddle at bottom center', () => {
    const p = Paddle.create(CANVAS_W, 600, 120);
    expect(p.x).toBe(400);
    expect(p.y).toBe(600 - 40); // PADDLE_Y_OFFSET = 40
    expect(p.width).toBe(120);
    expect(p.baseWidth).toBe(120);
  });

  it('moveBy adjusts x position', () => {
    const p = new Paddle(400, 560, 120);
    p.moveBy(50, CANVAS_W);
    expect(p.x).toBe(450);
  });

  it('moveBy clamps to left edge', () => {
    const p = new Paddle(400, 560, 120);
    p.moveBy(-500, CANVAS_W);
    expect(p.x).toBe(60); // half width
  });

  it('moveBy clamps to right edge', () => {
    const p = new Paddle(400, 560, 120);
    p.moveBy(500, CANVAS_W);
    expect(p.x).toBe(CANVAS_W - 60); // 800 - 60 = 740
  });

  it('moveTo sets absolute position and clamps', () => {
    const p = new Paddle(400, 560, 120);
    p.moveTo(-10, CANVAS_W);
    expect(p.x).toBe(60);

    p.moveTo(900, CANVAS_W);
    expect(p.x).toBe(CANVAS_W - 60);
  });

  it('resetWidth restores base width', () => {
    const p = new Paddle(400, 560, 120);
    p.width = 200;
    p.resetWidth();
    expect(p.width).toBe(120);
  });

  it('left/right/top/bottom getters are correct', () => {
    const p = new Paddle(400, 560, 120);
    expect(p.left).toBe(340);
    expect(p.right).toBe(460);
    expect(p.top).toBe(560 - 7); // PADDLE_HEIGHT/2 = 7
    expect(p.bottom).toBe(560 + 7);
  });
});

describe('clampPaddleX', () => {
  it('does not change x when within bounds', () => {
    expect(clampPaddleX(400, 120, 800)).toBe(400);
  });

  it('clamps to left boundary', () => {
    expect(clampPaddleX(0, 120, 800)).toBe(60);
    expect(clampPaddleX(30, 120, 800)).toBe(60);
  });

  it('clamps to right boundary', () => {
    expect(clampPaddleX(800, 120, 800)).toBe(740);
    expect(clampPaddleX(780, 120, 800)).toBe(740);
  });
});

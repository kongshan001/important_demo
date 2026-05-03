/**
 * ball.test.js - Tests for Ball class and helpers
 */

import { describe, it, expect } from 'vitest';
import { Ball, createBallAbovePaddle } from '../src/core/ball.js';
import { BALL_RADIUS } from '../src/config.js';

describe('Ball', () => {
  it('stores position and velocity', () => {
    const b = new Ball(10, 20, 3, -4);
    expect(b.x).toBe(10);
    expect(b.y).toBe(20);
    expect(b.vx).toBe(3);
    expect(b.vy).toBe(-4);
    expect(b.radius).toBe(BALL_RADIUS);
    expect(b.active).toBe(true);
  });

  it('update() moves by velocity', () => {
    const b = new Ball(100, 200, 5, -3);
    b.update();
    expect(b.x).toBe(105);
    expect(b.y).toBe(197);
  });

  it('speed returns magnitude of velocity', () => {
    const b = new Ball(0, 0, 3, 4);
    expect(b.speed).toBeCloseTo(5);
  });

  it('setSpeed scales velocity to target magnitude', () => {
    const b = new Ball(0, 0, 3, 4);
    b.setSpeed(10);
    expect(b.speed).toBeCloseTo(10);
    // Direction preserved
    expect(b.vx / b.vy).toBeCloseTo(3 / 4);
  });

  it('setSpeed on zero-velocity ball defaults to straight down', () => {
    const b = new Ball(50, 50, 0, 0);
    b.setSpeed(6);
    expect(b.vx).toBe(0);
    expect(b.vy).toBe(6);
  });

  it('clone produces an independent copy', () => {
    const b = new Ball(10, 20, 3, 4);
    const c = b.clone();
    expect(c.x).toBe(10);
    expect(c.y).toBe(20);
    expect(c.vx).toBe(3);
    expect(c.vy).toBe(4);
    // Mutating clone does not affect original
    c.x = 999;
    expect(b.x).toBe(10);
  });
});

describe('createBallAbovePaddle', () => {
  it('positions ball above the paddle', () => {
    const speed = 5;
    const ball = createBallAbovePaddle(400, 560, 14, speed);
    // Ball center should be above paddle top
    expect(ball.y).toBeLessThan(560 - 14 / 2);
    expect(ball.x).toBe(400);
    expect(ball.active).toBe(true);
  });

  it('ball speed is approximately correct', () => {
    const speed = 5;
    const ball = createBallAbovePaddle(400, 560, 14, speed);
    // Allow some tolerance due to random angle
    expect(ball.speed).toBeCloseTo(speed, 1);
  });

  it('ball moves upward (negative vy)', () => {
    const ball = createBallAbovePaddle(400, 560, 14, 5);
    expect(ball.vy).toBeLessThan(0);
  });
});

/**
 * collision.test.js - Tests for pure collision detection functions
 */

import { describe, it, expect } from 'vitest';
import {
  aabbOverlap,
  circleRectOverlap,
  reflectBallWalls,
  reflectBallPaddle,
  getCollisionFace,
  reflectByFace,
  ballBrickCollision,
} from '../src/core/collision.js';
import { Ball } from '../src/core/ball.js';
import { Paddle } from '../src/core/paddle.js';
import { Brick } from '../src/core/brick.js';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../src/config.js';

describe('aabbOverlap', () => {
  it('detects overlapping rectangles', () => {
    expect(aabbOverlap(
      { x: 0, y: 0, width: 10, height: 10 },
      { x: 5, y: 5, width: 10, height: 10 },
    )).toBe(true);
  });

  it('detects non-overlapping rectangles', () => {
    expect(aabbOverlap(
      { x: 0, y: 0, width: 10, height: 10 },
      { x: 20, y: 20, width: 10, height: 10 },
    )).toBe(false);
  });

  it('handles edge-touching as non-overlapping', () => {
    // Touching at the edge is not overlap in our convention
    expect(aabbOverlap(
      { x: 0, y: 0, width: 10, height: 10 },
      { x: 10, y: 0, width: 10, height: 10 },
    )).toBe(false);
  });
});

describe('circleRectOverlap', () => {
  it('detects circle inside rectangle', () => {
    expect(circleRectOverlap(50, 50, 5, 40, 40, 20, 20)).toBe(true);
  });

  it('detects circle overlapping rectangle edge', () => {
    // Circle center at (55, 50) with radius 10, rect from 40..60 x 40..60
    expect(circleRectOverlap(55, 50, 10, 40, 40, 20, 20)).toBe(true);
  });

  it('detects circle outside rectangle', () => {
    expect(circleRectOverlap(100, 100, 5, 40, 40, 20, 20)).toBe(false);
  });

  it('circle just touching edge is overlapping', () => {
    // Circle center at (70, 50), radius 10, rect ends at x=60
    expect(circleRectOverlap(70, 50, 10, 40, 40, 20, 20)).toBe(true);
  });
});

describe('reflectBallWalls', () => {
  it('reflects off left wall', () => {
    const b = new Ball(0, 300, -5, 2);
    const hit = reflectBallWalls(b);
    expect(hit.left).toBe(true);
    expect(b.vx).toBe(5); // reflected to positive
  });

  it('reflects off right wall', () => {
    const b = new Ball(CANVAS_WIDTH, 300, 5, 2);
    const hit = reflectBallWalls(b);
    expect(hit.right).toBe(true);
    expect(b.vx).toBe(-5);
  });

  it('reflects off top wall', () => {
    const b = new Ball(400, 0, 2, -5);
    const hit = reflectBallWalls(b);
    expect(hit.top).toBe(true);
    expect(b.vy).toBe(5);
  });

  it('detects bottom (ball lost)', () => {
    const b = new Ball(400, CANVAS_HEIGHT + 20, 0, 5);
    const hit = reflectBallWalls(b);
    expect(hit.bottom).toBe(true);
  });

  it('no hit when ball is in the middle', () => {
    const b = new Ball(400, 300, 2, 2);
    const hit = reflectBallWalls(b);
    expect(hit.left).toBe(false);
    expect(hit.right).toBe(false);
    expect(hit.top).toBe(false);
    expect(hit.bottom).toBe(false);
  });
});

describe('reflectBallPaddle', () => {
  it('reflects ball upward when hitting paddle center', () => {
    const paddle = new Paddle(400, 560, 120);
    // Ball moving downward, positioned at paddle center
    const b = new Ball(400, paddle.top - 5, 0, 5);
    const result = reflectBallPaddle(b, paddle);
    expect(result).toBe(true);
    expect(b.vy).toBeLessThan(0); // going up
    expect(b.vx).toBeCloseTo(0); // nearly vertical
  });

  it('reflects ball to the left when hitting paddle left side', () => {
    const paddle = new Paddle(400, 560, 120);
    const b = new Ball(paddle.left + 10, paddle.top - 5, 0, 5);
    reflectBallPaddle(b, paddle);
    expect(b.vx).toBeLessThan(0); // going left
    expect(b.vy).toBeLessThan(0); // going up
  });

  it('reflects ball to the right when hitting paddle right side', () => {
    const paddle = new Paddle(400, 560, 120);
    const b = new Ball(paddle.right - 10, paddle.top - 5, 0, 5);
    reflectBallPaddle(b, paddle);
    expect(b.vx).toBeGreaterThan(0); // going right
    expect(b.vy).toBeLessThan(0); // going up
  });

  it('preserves ball speed after reflection', () => {
    const paddle = new Paddle(400, 560, 120);
    const b = new Ball(400, paddle.top - 5, 0, 5);
    const originalSpeed = b.speed;
    reflectBallPaddle(b, paddle);
    expect(b.speed).toBeCloseTo(originalSpeed);
  });

  it('does not reflect when ball is moving upward', () => {
    const paddle = new Paddle(400, 560, 120);
    const b = new Ball(400, paddle.top - 5, 0, -5);
    const result = reflectBallPaddle(b, paddle);
    expect(result).toBe(false);
  });

  it('does not reflect when ball is not touching paddle', () => {
    const paddle = new Paddle(400, 560, 120);
    const b = new Ball(100, 100, 0, 5);
    const result = reflectBallPaddle(b, paddle);
    expect(result).toBe(false);
  });
});

describe('getCollisionFace', () => {
  it('returns "bottom" for ball above rect (nearest point is top edge, dy < 0)', () => {
    // Ball at (50,30), rect at (40,40,20,20). Nearest point on rect top edge.
    // dy = 30-40 = -10 < 0, so face = "bottom"
    const face = getCollisionFace(50, 30, 40, 40, 20, 20);
    expect(face).toBe('bottom');
  });

  it('returns "left" for ball to the right of rect', () => {
    const face = getCollisionFace(70, 50, 40, 40, 20, 20);
    expect(face).toBe('left');
  });

  it('returns "right" for ball to the left of rect', () => {
    const face = getCollisionFace(30, 50, 40, 40, 20, 20);
    expect(face).toBe('right');
  });

  it('returns "top" for ball below rect (nearest point is bottom edge, dy > 0)', () => {
    // Ball at (50,70), rect at (40,40,20,20). Nearest point on rect bottom edge.
    // dy = 70-60 = 10 > 0, so face = "top"
    const face = getCollisionFace(50, 70, 40, 40, 20, 20);
    expect(face).toBe('top');
  });
});

describe('reflectByFace', () => {
  it('flips vy for top/bottom face', () => {
    const b = new Ball(50, 50, 3, -4);
    reflectByFace(b, 'top');
    expect(b.vy).toBe(4);
    expect(b.vx).toBe(3);
  });

  it('flips vx for left/right face', () => {
    const b = new Ball(50, 50, 3, -4);
    reflectByFace(b, 'left');
    expect(b.vx).toBe(-3);
    expect(b.vy).toBe(-4);
  });
});

describe('ballBrickCollision', () => {
  it('detects collision and does not destroy brick with durability > 1', () => {
    const brick = new Brick(40, 40, 20, 20, 2);
    const b = new Ball(50, 35, 0, 3); // ball above, moving down into brick
    const result = ballBrickCollision(b, brick);
    expect(result.hit).toBe(true);
    expect(result.destroyed).toBe(false);
    expect(brick.alive).toBe(true);
    expect(brick.durability).toBe(1);
  });

  it('destroys brick when durability reaches 0', () => {
    const brick = new Brick(40, 40, 20, 20, 1);
    const b = new Ball(50, 35, 0, 3);
    const result = ballBrickCollision(b, brick);
    expect(result.hit).toBe(true);
    expect(result.destroyed).toBe(true);
    expect(brick.alive).toBe(false);
  });

  it('does not collide with dead brick', () => {
    const brick = new Brick(40, 40, 20, 20, 1);
    brick.hit(); // kill it
    const b = new Ball(50, 35, 0, 3);
    const result = ballBrickCollision(b, brick);
    expect(result.hit).toBe(false);
  });

  it('does not collide when ball is far away', () => {
    const brick = new Brick(40, 40, 20, 20, 1);
    const b = new Ball(300, 300, 0, 3);
    const result = ballBrickCollision(b, brick);
    expect(result.hit).toBe(false);
  });
});

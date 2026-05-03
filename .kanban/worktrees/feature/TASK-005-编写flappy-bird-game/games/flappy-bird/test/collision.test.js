/**
 * Unit tests for collision detection pure functions.
 */
import { describe, it, expect } from 'vitest';
import { rectIntersect, birdPipeCollision, birdBoundaryCollision } from '../src/physics/collision.js';

describe('rectIntersect', () => {
  it('should return true for overlapping rectangles', () => {
    const a = { x: 0, y: 0, width: 50, height: 50 };
    const b = { x: 25, y: 25, width: 50, height: 50 };
    expect(rectIntersect(a, b)).toBe(true);
  });

  it('should return false for non-overlapping rectangles (horizontal)', () => {
    const a = { x: 0, y: 0, width: 50, height: 50 };
    const b = { x: 100, y: 0, width: 50, height: 50 };
    expect(rectIntersect(a, b)).toBe(false);
  });

  it('should return false for non-overlapping rectangles (vertical)', () => {
    const a = { x: 0, y: 0, width: 50, height: 50 };
    const b = { x: 0, y: 100, width: 50, height: 50 };
    expect(rectIntersect(a, b)).toBe(false);
  });

  it('should return false for adjacent rectangles (edge touching, no overlap)', () => {
    const a = { x: 0, y: 0, width: 50, height: 50 };
    const b = { x: 50, y: 0, width: 50, height: 50 };
    expect(rectIntersect(a, b)).toBe(false);
  });

  it('should return true for fully contained rectangle', () => {
    const a = { x: 0, y: 0, width: 100, height: 100 };
    const b = { x: 25, y: 25, width: 10, height: 10 };
    expect(rectIntersect(a, b)).toBe(true);
  });

  it('should return true for partial overlap', () => {
    const a = { x: 10, y: 10, width: 30, height: 30 };
    const b = { x: 30, y: 30, width: 30, height: 30 };
    expect(rectIntersect(a, b)).toBe(true);
  });
});

describe('birdPipeCollision', () => {
  it('should detect collision with top pipe', () => {
    const birdBox = { x: 80, y: 50, width: 34, height: 24 };
    const pipe = {
      topPipe: { x: 80, y: 0, width: 52, height: 100 },
      bottomPipe: { x: 80, y: 240, width: 52, height: 360 }
    };
    expect(birdPipeCollision(birdBox, pipe)).toBe(true);
  });

  it('should detect collision with bottom pipe', () => {
    const birdBox = { x: 80, y: 230, width: 34, height: 24 };
    const pipe = {
      topPipe: { x: 80, y: 0, width: 52, height: 100 },
      bottomPipe: { x: 80, y: 240, width: 52, height: 360 }
    };
    expect(birdPipeCollision(birdBox, pipe)).toBe(true);
  });

  it('should not collide when bird is in the gap', () => {
    const birdBox = { x: 80, y: 150, width: 34, height: 24 };
    const pipe = {
      topPipe: { x: 80, y: 0, width: 52, height: 100 },
      bottomPipe: { x: 80, y: 240, width: 52, height: 360 }
    };
    expect(birdPipeCollision(birdBox, pipe)).toBe(false);
  });

  it('should not collide when bird is before the pipe horizontally', () => {
    const birdBox = { x: 20, y: 50, width: 34, height: 24 };
    const pipe = {
      topPipe: { x: 80, y: 0, width: 52, height: 100 },
      bottomPipe: { x: 80, y: 240, width: 52, height: 360 }
    };
    expect(birdPipeCollision(birdBox, pipe)).toBe(false);
  });

  it('should not collide when bird is past the pipe', () => {
    const birdBox = { x: 140, y: 50, width: 34, height: 24 };
    const pipe = {
      topPipe: { x: 80, y: 0, width: 52, height: 100 },
      bottomPipe: { x: 80, y: 240, width: 52, height: 360 }
    };
    expect(birdPipeCollision(birdBox, pipe)).toBe(false);
  });
});

describe('birdBoundaryCollision', () => {
  it('should detect collision with ground', () => {
    // Canvas 600, ground 60, so ground starts at y=540
    const birdBox = { x: 80, y: 520, width: 34, height: 24 };
    // 520 + 24 = 544 >= 540 -> collision
    expect(birdBoundaryCollision(birdBox, 600, 60)).toBe(true);
  });

  it('should detect collision when bird is exactly at ground', () => {
    const birdBox = { x: 80, y: 540, width: 34, height: 24 };
    expect(birdBoundaryCollision(birdBox, 600, 60)).toBe(true);
  });

  it('should detect collision with ceiling (y <= 0)', () => {
    const birdBox = { x: 80, y: -5, width: 34, height: 24 };
    expect(birdBoundaryCollision(birdBox, 600, 60)).toBe(true);
  });

  it('should not collide when bird is in safe zone', () => {
    const birdBox = { x: 80, y: 100, width: 34, height: 24 };
    expect(birdBoundaryCollision(birdBox, 600, 60)).toBe(false);
  });

  it('should not collide when bird is just above ground', () => {
    // ground at y=540, bird bottom at 539
    const birdBox = { x: 80, y: 515, width: 34, height: 24 };
    expect(birdBoundaryCollision(birdBox, 600, 60)).toBe(false);
  });
});

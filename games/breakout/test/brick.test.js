/**
 * brick.test.js - Tests for Brick class and layout generation
 */

import { describe, it, expect } from 'vitest';
import { Brick, generateBricks } from '../src/core/brick.js';
import { BRICK_COLORS, BRICK_SCORES } from '../src/config.js';

describe('Brick', () => {
  it('stores position and durability', () => {
    const b = new Brick(10, 20, 70, 24, 2);
    expect(b.x).toBe(10);
    expect(b.y).toBe(20);
    expect(b.width).toBe(70);
    expect(b.height).toBe(24);
    expect(b.durability).toBe(2);
    expect(b.alive).toBe(true);
  });

  it('hit() decrements durability', () => {
    const b = new Brick(10, 20, 70, 24, 2);
    const destroyed = b.hit();
    expect(destroyed).toBe(false);
    expect(b.durability).toBe(1);
    expect(b.alive).toBe(true);
  });

  it('hit() returns true and sets alive=false when durability reaches 0', () => {
    const b = new Brick(10, 20, 70, 24, 1);
    const destroyed = b.hit();
    expect(destroyed).toBe(true);
    expect(b.alive).toBe(false);
    expect(b.durability).toBe(0);
  });

  it('hit() on dead brick returns false', () => {
    const b = new Brick(10, 20, 70, 24, 1);
    b.hit(); // destroy
    const result = b.hit();
    expect(result).toBe(false);
  });

  it('color matches durability level', () => {
    const b1 = new Brick(0, 0, 70, 24, 1);
    expect(b1.color).toBe(BRICK_COLORS[0]);

    const b2 = new Brick(0, 0, 70, 24, 2);
    expect(b2.color).toBe(BRICK_COLORS[1]);

    const b3 = new Brick(0, 0, 70, 24, 3);
    expect(b3.color).toBe(BRICK_COLORS[2]);
  });

  it('color updates after durability decreases', () => {
    const b = new Brick(0, 0, 70, 24, 2);
    expect(b.color).toBe(BRICK_COLORS[1]);
    b.hit();
    expect(b.color).toBe(BRICK_COLORS[0]);
  });

  it('score is based on initial durability', () => {
    const b = new Brick(0, 0, 70, 24, 3);
    expect(b.score).toBe(BRICK_SCORES[2]);
  });

  it('score remains constant after durability decreases', () => {
    const b = new Brick(0, 0, 70, 24, 3);
    expect(b.score).toBe(BRICK_SCORES[2]);
    b.hit();
    expect(b.durability).toBe(2);
    // Score should still be based on initial durability (3)
    expect(b.score).toBe(BRICK_SCORES[2]);
    b.hit();
    expect(b.durability).toBe(1);
    // Score should still be based on initial durability (3)
    expect(b.score).toBe(BRICK_SCORES[2]);
  });

  it('right and bottom getters', () => {
    const b = new Brick(10, 20, 70, 24, 1);
    expect(b.right).toBe(80);
    expect(b.bottom).toBe(44);
  });
});

describe('generateBricks', () => {
  it('generates bricks from a grid', () => {
    const grid = [
      [1, 1, 1],
      [0, 2, 0],
    ];
    const bricks = generateBricks(grid);
    // Row 0: 3 bricks, Row 1: 1 brick (middle only)
    expect(bricks).toHaveLength(4);
  });

  it('skips cells with value 0', () => {
    const grid = [
      [0, 0, 0],
      [0, 0, 0],
    ];
    const bricks = generateBricks(grid);
    expect(bricks).toHaveLength(0);
  });

  it('positions bricks according to grid layout', () => {
    const grid = [[1, 1]];
    const bricks = generateBricks(grid);
    // Second brick should be offset by BRICK_WIDTH + BRICK_PADDING
    const dx = bricks[1].x - bricks[0].x;
    expect(dx).toBe(74); // 70 + 4 padding
  });

  it('preserves durability values from grid', () => {
    const grid = [[1, 2, 3]];
    const bricks = generateBricks(grid);
    expect(bricks[0].durability).toBe(1);
    expect(bricks[1].durability).toBe(2);
    expect(bricks[2].durability).toBe(3);
  });
});

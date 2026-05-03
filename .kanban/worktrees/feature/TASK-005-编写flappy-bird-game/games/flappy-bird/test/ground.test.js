/**
 * Unit tests for Ground class - construction, update, reset, and getBoundingBox.
 */
import { describe, it, expect } from 'vitest';
import { Ground } from '../src/core/ground.js';
import { CANVAS_WIDTH, CANVAS_HEIGHT, GROUND_HEIGHT, GROUND_SCROLL_SPEED } from '../src/config.js';

describe('Ground', () => {
  // --- Construction ---

  it('should initialize at the correct Y position', () => {
    const ground = new Ground();
    expect(ground.y).toBe(CANVAS_HEIGHT - GROUND_HEIGHT);
  });

  it('should have the correct height', () => {
    const ground = new Ground();
    expect(ground.height).toBe(GROUND_HEIGHT);
  });

  it('should start with zero scroll offset', () => {
    const ground = new Ground();
    expect(ground.scrollOffset).toBe(0);
  });

  // --- Update ---

  it('should increase scroll offset on update', () => {
    const ground = new Ground();
    ground.update(1 / 60);
    expect(ground.scrollOffset).toBeGreaterThan(0);
  });

  it('should accumulate scroll offset over multiple updates', () => {
    const ground = new Ground();
    const dt = 1 / 60;
    ground.update(dt);
    const offset1 = ground.scrollOffset;
    ground.update(dt);
    const offset2 = ground.scrollOffset;
    expect(offset2).toBeGreaterThan(offset1);
  });

  it('should use default GROUND_SCROLL_SPEED when no speed is given', () => {
    const ground = new Ground();
    const dt = 1;
    ground.update(dt);
    // offset should be GROUND_SCROLL_SPEED * 1 = GROUND_SCROLL_SPEED, modulo 24
    const expected = GROUND_SCROLL_SPEED % 24;
    expect(ground.scrollOffset).toBeCloseTo(expected, 0);
  });

  it('should use custom speed when provided', () => {
    const ground = new Ground();
    const customSpeed = 300;
    const dt = 1;
    ground.update(dt, customSpeed);
    // offset = (0 + 300 * 1) % 24 = 300 % 24 = 12
    expect(ground.scrollOffset).toBeCloseTo(300 % 24, 0);
  });

  it('should wrap scroll offset at 24 (modulo)', () => {
    const ground = new Ground();
    // Speed * dt = large value, should wrap
    ground.update(1, 1000);
    // 1000 % 24 = 16
    expect(ground.scrollOffset).toBe(1000 % 24);
  });

  it('should wrap scroll offset back to zero when reaching 24', () => {
    const ground = new Ground();
    // Set scrollOffset near 24
    ground.scrollOffset = 23;
    ground.update(1 / GROUND_SCROLL_SPEED);
    // After update: (23 + GROUND_SCROLL_SPEED * (1/GROUND_SCROLL_SPEED)) % 24 = (23 + 1) % 24 = 0
    expect(ground.scrollOffset).toBeCloseTo(0, 5);
  });

  // --- Reset ---

  it('should reset scroll offset to zero', () => {
    const ground = new Ground();
    ground.update(1, 300);
    expect(ground.scrollOffset).not.toBe(0);
    ground.reset();
    expect(ground.scrollOffset).toBe(0);
  });

  it('should not change y or height on reset', () => {
    const ground = new Ground();
    const originalY = ground.y;
    const originalHeight = ground.height;
    ground.reset();
    expect(ground.y).toBe(originalY);
    expect(ground.height).toBe(originalHeight);
  });

  // --- getBoundingBox ---

  it('should return correct bounding box', () => {
    const ground = new Ground();
    const box = ground.getBoundingBox();
    expect(box).toEqual({
      x: 0,
      y: CANVAS_HEIGHT - GROUND_HEIGHT,
      width: CANVAS_WIDTH,
      height: GROUND_HEIGHT
    });
  });

  it('should have width equal to CANVAS_WIDTH (not CANVAS_HEIGHT)', () => {
    const ground = new Ground();
    const box = ground.getBoundingBox();
    expect(box.width).toBe(CANVAS_WIDTH);
    // Explicitly ensure it is NOT CANVAS_HEIGHT (this was a bug)
    expect(box.width).not.toBe(CANVAS_HEIGHT);
  });

  it('should have x at 0', () => {
    const ground = new Ground();
    const box = ground.getBoundingBox();
    expect(box.x).toBe(0);
  });

  it('should have correct y value matching ground top edge', () => {
    const ground = new Ground();
    const box = ground.getBoundingBox();
    expect(box.y).toBe(CANVAS_HEIGHT - GROUND_HEIGHT);
  });

  it('should have height equal to GROUND_HEIGHT', () => {
    const ground = new Ground();
    const box = ground.getBoundingBox();
    expect(box.height).toBe(GROUND_HEIGHT);
  });

  // --- Collision scenario ---

  it('should produce a bounding box that detects bird collision at ground level', () => {
    const ground = new Ground();
    const box = ground.getBoundingBox();
    // Simulate a bird at ground level
    const birdAtGround = {
      x: 80,
      y: box.y - 10,
      width: 34,
      height: 24
    };
    // Bird bottom = box.y - 10 + 24 = box.y + 14 > box.y, so overlapping
    const birdBottom = birdAtGround.y + birdAtGround.height;
    expect(birdBottom).toBeGreaterThan(box.y);
  });

  it('should produce a bounding box that does NOT collide with bird above ground', () => {
    const ground = new Ground();
    const box = ground.getBoundingBox();
    // Simulate a bird well above ground
    const birdAbove = {
      x: 80,
      y: box.y - 50,
      width: 34,
      height: 24
    };
    // Bird bottom = box.y - 50 + 24 = box.y - 26 < box.y
    const birdBottom = birdAbove.y + birdAbove.height;
    expect(birdBottom).toBeLessThan(box.y);
  });
});

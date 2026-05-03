/**
 * Unit tests for Bird class.
 */
import { describe, it, expect } from 'vitest';
import { Bird } from '../src/core/bird.js';

describe('Bird', () => {
  it('should have correct initial state', () => {
    const bird = new Bird(80, 200);
    expect(bird.x).toBe(80);
    expect(bird.y).toBe(200);
    expect(bird.velocityY).toBe(0);
    expect(bird.rotation).toBe(0);
    expect(bird.width).toBe(34);
    expect(bird.height).toBe(24);
  });

  it('should update position using gravity on update', () => {
    const bird = new Bird(80, 200);
    bird.update(1 / 60);
    // After one frame, velocity should increase (gravity applied)
    expect(bird.velocityY).toBeGreaterThan(0);
    // Position should move down
    expect(bird.y).toBeGreaterThan(200);
  });

  it('should apply jump force when jump() is called', () => {
    const bird = new Bird(80, 200);
    bird.jump();
    expect(bird.velocityY).toBe(-350);
  });

  it('should reset to initial state', () => {
    const bird = new Bird(80, 200);
    bird.update(0.5);
    bird.jump();
    bird.reset(300);
    expect(bird.y).toBe(300);
    expect(bird.velocityY).toBe(0);
    expect(bird.rotation).toBe(0);
  });

  it('should return correct bounding box', () => {
    const bird = new Bird(80, 200);
    const box = bird.getBoundingBox();
    expect(box).toEqual({ x: 80, y: 200, width: 34, height: 24 });
  });

  it('should update rotation based on velocity', () => {
    const bird = new Bird(80, 200);
    // Falling bird should tilt down
    bird.velocityY = 400;
    bird._updateRotation(0.1);
    expect(bird.rotation).toBeGreaterThan(0);

    // Rising bird should tilt up
    bird.velocityY = -300;
    bird._updateRotation(0.5);
    expect(bird.rotation).toBeLessThan(0);
  });

  it('should not exceed max fall speed after multiple updates', () => {
    const bird = new Bird(80, 200);
    // Simulate many frames of free fall
    for (let i = 0; i < 300; i++) {
      bird.update(1 / 60);
    }
    expect(bird.velocityY).toBeLessThanOrEqual(600);
  });
});

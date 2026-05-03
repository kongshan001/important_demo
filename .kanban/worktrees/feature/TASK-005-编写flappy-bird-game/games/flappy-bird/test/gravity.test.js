/**
 * Unit tests for gravity physics pure functions.
 */
import { describe, it, expect } from 'vitest';
import { applyGravity, clampVelocity, applyJump } from '../src/physics/gravity.js';

describe('applyGravity', () => {
  it('should increase downward velocity when gravity is applied', () => {
    const bird = { velocityY: 0, y: 100 };
    const result = applyGravity(bird, 1, { gravity: 1000 });
    expect(result.velocityY).toBe(1000);
  });

  it('should increase velocity each frame (free fall acceleration)', () => {
    const bird = { velocityY: 0, y: 100 };
    const config = { gravity: 1200 };
    const dt = 1 / 60;

    const r1 = applyGravity(bird, dt, config);
    expect(r1.velocityY).toBeCloseTo(20, 0);
    const r2 = applyGravity(r1, dt, config);
    expect(r2.velocityY).toBeCloseTo(40, 0);
    const r3 = applyGravity(r2, dt, config);
    expect(r3.velocityY).toBeCloseTo(60, 0);
  });

  it('should move bird downward based on velocity', () => {
    const bird = { velocityY: 100, y: 200 };
    const result = applyGravity(bird, 0.5, { gravity: 0 });
    expect(result.y).toBeCloseTo(250, 0);
  });

  it('should combine gravity acceleration and position update', () => {
    const bird = { velocityY: 0, y: 0 };
    const result = applyGravity(bird, 1, { gravity: 1000 });
    // velocity = 0 + 1000*1 = 1000
    // y = 0 + 1000*1 = 1000
    expect(result.velocityY).toBe(1000);
    expect(result.y).toBe(1000);
  });

  it('should not modify the original bird object (pure function)', () => {
    const bird = { velocityY: 50, y: 100 };
    const result = applyGravity(bird, 0.1, { gravity: 500 });
    expect(bird.velocityY).toBe(50);
    expect(bird.y).toBe(100);
    expect(result).not.toBe(bird);
  });
});

describe('clampVelocity', () => {
  it('should return velocity unchanged if below max speed', () => {
    expect(clampVelocity(300, 600)).toBe(300);
  });

  it('should clamp velocity to max speed when exceeded', () => {
    expect(clampVelocity(800, 600)).toBe(600);
  });

  it('should return negative velocity unchanged (upward movement)', () => {
    expect(clampVelocity(-350, 600)).toBe(-350);
  });

  it('should handle zero velocity', () => {
    expect(clampVelocity(0, 600)).toBe(0);
  });

  it('should handle exactly max speed', () => {
    expect(clampVelocity(600, 600)).toBe(600);
  });
});

describe('applyJump', () => {
  it('should set velocity to jump force', () => {
    const bird = { velocityY: 200 };
    const result = applyJump(bird, -350);
    expect(result.velocityY).toBe(-350);
  });

  it('should override current downward velocity', () => {
    const bird = { velocityY: 500 };
    const result = applyJump(bird, -350);
    expect(result.velocityY).toBe(-350);
  });

  it('should not modify the original bird object', () => {
    const bird = { velocityY: 200 };
    const result = applyJump(bird, -350);
    expect(bird.velocityY).toBe(200);
    expect(result).not.toBe(bird);
  });

  it('should apply even when bird is already moving upward', () => {
    const bird = { velocityY: -100 };
    const result = applyJump(bird, -350);
    expect(result.velocityY).toBe(-350);
  });
});

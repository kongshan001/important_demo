/**
 * @fileoverview Unit tests for collision entities.
 */

import { describe, it, expect } from 'vitest';
import { vec2 } from '../src/core/physics.js';
import { createBumper, createSlingshot, createWall } from '../src/core/entities.js';

describe('createBumper', () => {
  it('creates a bumper with default values', () => {
    const b = createBumper({ x: 100, y: 200 });
    expect(b.type).toBe('bumper');
    expect(b.x).toBe(100);
    expect(b.y).toBe(200);
    expect(b.radius).toBe(22); // BUMPER_RADIUS default
    expect(b.score).toBe(100);
  });

  it('creates a bumper with custom values', () => {
    const b = createBumper({ x: 50, y: 50, radius: 30, score: 200 });
    expect(b.radius).toBe(30);
    expect(b.score).toBe(200);
  });

  it('detects collision with a ball', () => {
    const b = createBumper({ x: 100, y: 100, radius: 20 });
    const ball = { x: 115, y: 100, radius: 10 };
    const result = b.checkCollision(ball);
    expect(result.colliding).toBe(true);
  });

  it('detects no collision with a distant ball', () => {
    const b = createBumper({ x: 100, y: 100, radius: 20 });
    const ball = { x: 200, y: 100, radius: 10 };
    const result = b.checkCollision(ball);
    expect(result.colliding).toBe(false);
  });

  it('returns a bounce velocity', () => {
    const b = createBumper({ x: 100, y: 100 });
    const vel = vec2(100, 0);
    const normal = vec2(-1, 0);
    const result = b.computeBounce(vel, normal);
    // Should have speed boost
    expect(Math.abs(result.x)).toBeGreaterThan(0);
  });

  it('flashes on hit', () => {
    const b = createBumper({ x: 100, y: 100 });
    b.hit();
    const color = b.getCurrentColor();
    expect(color).toBe(b.hitColor);
  });

  it('returns to normal color after flash', () => {
    const b = createBumper({ x: 100, y: 100 });
    b.hit();
    b.update(0.3); // Drain past flash duration (200ms = 0.2s)
    const color = b.getCurrentColor();
    expect(color).toBe(b.color);
  });

  it('returns a snapshot', () => {
    const b = createBumper({ x: 100, y: 200, radius: 25 });
    const snap = b.getSnapshot();
    expect(snap.type).toBe('bumper');
    expect(snap.x).toBe(100);
    expect(snap.y).toBe(200);
    expect(snap.radius).toBe(25);
  });
});

describe('createSlingshot', () => {
  const vertices = [
    { x: 50, y: 350 },
    { x: 100, y: 300 },
    { x: 100, y: 400 },
  ];

  it('creates a slingshot with default values', () => {
    const s = createSlingshot({ vertices });
    expect(s.type).toBe('slingshot');
    expect(s.score).toBe(50);
    expect(s.vertices).toEqual(vertices);
  });

  it('detects collision with a ball near an edge', () => {
    const s = createSlingshot({ vertices });
    const ball = { x: 55, y: 355, radius: 10 };
    const result = s.checkCollision(ball);
    expect(result.colliding).toBe(true);
  });

  it('detects no collision with distant ball', () => {
    const s = createSlingshot({ vertices });
    const ball = { x: 200, y: 200, radius: 10 };
    const result = s.checkCollision(ball);
    expect(result.colliding).toBe(false);
  });

  it('returns a bounce velocity with kick', () => {
    const s = createSlingshot({ vertices });
    const vel = vec2(0, -100);
    const normal = vec2(-1, 0);
    const result = s.computeBounce(vel, normal);
    expect(result.x).toBeLessThan(-100); // Kick adds force
  });

  it('flashes on hit', () => {
    const s = createSlingshot({ vertices });
    s.hit();
    const color = s.getCurrentColor();
    expect(color).toBe(s.hitColor);
  });

  it('returns to normal color after flash via update', () => {
    const s = createSlingshot({ vertices });
    s.hit();
    s.update(0.2); // SLINGSHOT_FLASH_DURATION = 150ms
    const color = s.getCurrentColor();
    expect(color).toBe(s.color);
  });

  it('getCurrentColor is pure (no side effects)', () => {
    const b = createBumper({ x: 100, y: 100 });
    b.hit();
    const color1 = b.getCurrentColor();
    const color2 = b.getCurrentColor();
    // Calling getCurrentColor twice should not change the result
    expect(color1).toBe(color2);
    // flashTimer should still be at flashDuration since no update() was called
    const snap = b.getSnapshot();
    expect(snap.flashTimer).toBe(b.flashDuration);
  });

  it('returns a snapshot', () => {
    const s = createSlingshot({ vertices });
    const snap = s.getSnapshot();
    expect(snap.type).toBe('slingshot');
    expect(snap.vertices).toEqual(vertices);
  });
});

describe('createWall', () => {
  it('creates a wall with given dimensions', () => {
    const w = createWall({ x: 0, y: 0, width: 100, height: 10 });
    expect(w.type).toBe('wall');
    expect(w.x).toBe(0);
    expect(w.y).toBe(0);
    expect(w.width).toBe(100);
    expect(w.height).toBe(10);
    expect(w.score).toBe(0);
  });

  it('detects collision with a ball', () => {
    const w = createWall({ x: 0, y: 0, width: 100, height: 10 });
    const ball = { x: 50, y: 5, radius: 10 };
    const result = w.checkCollision(ball);
    expect(result.colliding).toBe(true);
  });

  it('detects no collision with distant ball', () => {
    const w = createWall({ x: 0, y: 0, width: 100, height: 10 });
    const ball = { x: 50, y: 50, radius: 5 };
    const result = w.checkCollision(ball);
    expect(result.colliding).toBe(false);
  });

  it('returns a bounce velocity', () => {
    const w = createWall({ x: 0, y: 0, width: 100, height: 10 });
    const vel = vec2(0, 100);
    const normal = vec2(0, -1);
    const result = w.computeBounce(vel, normal);
    expect(result.y).toBeLessThan(0);
  });

  it('hit does nothing (walls do not flash)', () => {
    const w = createWall({ x: 0, y: 0, width: 100, height: 10 });
    w.hit(); // Should not throw
    expect(w.getCurrentColor()).toBe(w.color);
  });

  it('returns a snapshot', () => {
    const w = createWall({ x: 10, y: 20, width: 30, height: 5 });
    const snap = w.getSnapshot();
    expect(snap.type).toBe('wall');
    expect(snap.x).toBe(10);
    expect(snap.y).toBe(20);
    expect(snap.width).toBe(30);
    expect(snap.height).toBe(5);
  });
});

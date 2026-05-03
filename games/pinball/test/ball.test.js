/**
 * @fileoverview Unit tests for ball entity.
 */

import { describe, it, expect } from 'vitest';
import { createBall } from '../src/core/ball.js';

describe('createBall', () => {
  it('creates a ball with default values', () => {
    const b = createBall();
    expect(b.type).toBe('ball');
    expect(b.x).toBe(0);
    expect(b.y).toBe(0);
    expect(b.radius).toBe(8);
    expect(b.isActive()).toBe(false);
  });

  it('creates a ball at given position', () => {
    const b = createBall({ x: 100, y: 200 });
    expect(b.x).toBe(100);
    expect(b.y).toBe(200);
  });

  it('activates and deactivates', () => {
    const b = createBall();
    expect(b.isActive()).toBe(false);
    b.activate();
    expect(b.isActive()).toBe(true);
    b.deactivate();
    expect(b.isActive()).toBe(false);
  });

  it('sets and gets velocity', () => {
    const b = createBall();
    b.setVelocity(100, 200);
    expect(b.vx).toBe(100);
    expect(b.vy).toBe(200);
  });

  it('clamps velocity to max speed', () => {
    const b = createBall();
    b.setVelocity(1000, 1000);
    const speed = b.getSpeed();
    expect(speed).toBeLessThanOrEqual(1200); // MAX_BALL_SPEED
  });

  it('gets speed', () => {
    const b = createBall();
    b.setVelocity(30, 40);
    expect(b.getSpeed()).toBeCloseTo(50);
  });

  it('updates position based on velocity', () => {
    const b = createBall({ x: 0, y: 0 });
    b.activate();
    b.setVelocity(100, 200);
    b.update(0.5);
    expect(b.x).toBeCloseTo(50);
    expect(b.y).toBeCloseTo(100);
  });

  it('does not update when inactive', () => {
    const b = createBall({ x: 0, y: 0 });
    b.setVelocity(100, 100);
    b.update(1);
    expect(b.x).toBe(0);
    expect(b.y).toBe(0);
  });

  it('maintains a trail', () => {
    const b = createBall({ x: 0, y: 0 });
    b.activate();
    b.setVelocity(100, 0);
    b.update(1);
    b.update(1);
    const trail = b.getTrail();
    expect(trail.length).toBe(2);
    expect(trail[0].x).toBe(0);
  });

  it('limits trail length', () => {
    const b = createBall({ x: 0, y: 0 });
    b.activate();
    b.setVelocity(100, 0);
    for (let i = 0; i < 20; i++) {
      b.update(0.1);
    }
    const trail = b.getTrail();
    expect(trail.length).toBeLessThanOrEqual(8); // BALL_TRAIL_LENGTH
  });

  it('sets position directly', () => {
    const b = createBall();
    b.setPosition(50, 60);
    expect(b.x).toBe(50);
    expect(b.y).toBe(60);
  });

  it('resets to initial state', () => {
    const b = createBall({ x: 100, y: 100 });
    b.activate();
    b.setVelocity(50, 50);
    b.update(1);
    b.reset();
    expect(b.x).toBe(0);
    expect(b.y).toBe(0);
    expect(b.vx).toBe(0);
    expect(b.vy).toBe(0);
    expect(b.isActive()).toBe(false);
  });

  it('returns a snapshot', () => {
    const b = createBall({ x: 100, y: 200 });
    b.activate();
    b.setVelocity(30, 40);
    const snap = b.getSnapshot();
    expect(snap.type).toBe('ball');
    expect(snap.x).toBe(100);
    expect(snap.y).toBe(200);
    expect(snap.vx).toBe(30);
    expect(snap.vy).toBe(40);
    expect(snap.active).toBe(true);
  });
});

/**
 * @fileoverview Unit tests for flipper entity.
 */

import { describe, it, expect } from 'vitest';
import { createFlipper } from '../src/core/flipper.js';

describe('createFlipper', () => {
  it('creates a left flipper with default values', () => {
    const f = createFlipper({ pivotX: 120, pivotY: 640, side: 'left' });
    expect(f.type).toBe('flipper');
    expect(f.side).toBe('left');
    expect(f.pivotX).toBe(120);
    expect(f.pivotY).toBe(640);
  });

  it('creates a right flipper', () => {
    const f = createFlipper({ pivotX: 280, pivotY: 640, side: 'right' });
    expect(f.side).toBe('right');
  });

  it('starts at rest angle', () => {
    const f = createFlipper({ pivotX: 120, pivotY: 640, side: 'left' });
    const angle = f.getAngle();
    expect(angle).toBeCloseTo(0.45); // FLIPPER_REST_ANGLE * 1 (left direction)
  });

  it('rotates toward active angle when activated', () => {
    const f = createFlipper({ pivotX: 120, pivotY: 640, side: 'left' });
    f.activate();
    f.update(1); // 1 second is enough to reach target
    expect(f.getAngle()).toBeCloseTo(-0.45); // FLIPPER_ACTIVE_ANGLE * 1
  });

  it('returns to rest angle when deactivated', () => {
    const f = createFlipper({ pivotX: 120, pivotY: 640, side: 'left' });
    f.activate();
    f.update(1);
    f.deactivate();
    f.update(1);
    expect(f.getAngle()).toBeCloseTo(0.45);
  });

  it('reports isActive state', () => {
    const f = createFlipper({ pivotX: 120, pivotY: 640, side: 'left' });
    expect(f.getIsActive()).toBe(false);
    f.activate();
    expect(f.getIsActive()).toBe(true);
    f.deactivate();
    expect(f.getIsActive()).toBe(false);
  });

  it('returns tip position', () => {
    const f = createFlipper({ pivotX: 120, pivotY: 640, side: 'left' });
    const tip = f.getTipPosition();
    // At rest angle (0.45 rad), tip should be offset from pivot
    expect(tip.x).not.toBe(120);
    expect(tip.y).not.toBe(640);
    // Tip X should be greater than pivot X
    expect(tip.x).toBeGreaterThan(120);
  });

  it('returns endpoints', () => {
    const f = createFlipper({ pivotX: 120, pivotY: 640, side: 'left' });
    const ep = f.getEndpoints();
    expect(ep.pivot.x).toBe(120);
    expect(ep.pivot.y).toBe(640);
    expect(ep.tip).toBeDefined();
  });

  it('detects collision with a ball', () => {
    const f = createFlipper({ pivotX: 120, pivotY: 640, side: 'left' });
    f.update(0); // Initialize
    const tip = f.getTipPosition();
    const midX = (120 + tip.x) / 2;
    const midY = (640 + tip.y) / 2;
    // Ball right on the flipper surface
    const ball = { x: midX, y: midY - 10, radius: 8, vx: 0, vy: 100 };
    const result = f.checkCollision(ball);
    expect(result.colliding).toBe(true);
  });

  it('detects no collision with distant ball', () => {
    const f = createFlipper({ pivotX: 120, pivotY: 640, side: 'left' });
    const ball = { x: 300, y: 300, radius: 8, vx: 0, vy: 0 };
    const result = f.checkCollision(ball);
    expect(result.colliding).toBe(false);
  });

  it('returns bounce velocity', () => {
    const f = createFlipper({ pivotX: 120, pivotY: 640, side: 'left' });
    f.activate();
    f.update(0.016);
    const normal = { x: 0, y: -1 };
    const contactPoint = { x: 150, y: 630 };
    const result = f.computeBounce({ x: 0, y: 100 }, normal, contactPoint);
    expect(result.y).toBeLessThan(0);
  });

  it('resets to rest state', () => {
    const f = createFlipper({ pivotX: 120, pivotY: 640, side: 'left' });
    f.activate();
    f.update(0.5);
    f.reset();
    expect(f.getIsActive()).toBe(false);
    expect(f.getAngle()).toBeCloseTo(0.45);
  });

  it('returns a snapshot', () => {
    const f = createFlipper({ pivotX: 120, pivotY: 640, side: 'left' });
    const snap = f.getSnapshot();
    expect(snap.type).toBe('flipper');
    expect(snap.side).toBe('left');
    expect(snap.pivotX).toBe(120);
    expect(snap.pivotY).toBe(640);
    expect(snap.angle).toBeDefined();
  });

  it('right flipper mirrors direction', () => {
    const f = createFlipper({ pivotX: 280, pivotY: 640, side: 'right' });
    const restAngle = f.getAngle();
    // Right flipper rest angle should be negative of left
    expect(restAngle).toBeCloseTo(-0.45);
  });
});

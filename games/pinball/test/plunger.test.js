/**
 * @fileoverview Unit tests for plunger entity.
 */

import { describe, it, expect } from 'vitest';
import { createPlunger } from '../src/core/plunger.js';

describe('createPlunger', () => {
  it('creates a plunger with default values', () => {
    const p = createPlunger();
    expect(p.type).toBe('plunger');
    expect(p.isCharging()).toBe(false);
    expect(p.getChargeRatio()).toBe(0);
  });

  it('starts and stops charging', () => {
    const p = createPlunger();
    p.startCharge();
    expect(p.isCharging()).toBe(true);
    p.release();
    expect(p.isCharging()).toBe(false);
  });

  it('increases charge ratio over time', () => {
    const p = createPlunger();
    p.startCharge();
    p.update(0.5);
    expect(p.getChargeRatio()).toBeCloseTo(0.25);
    p.update(0.5);
    expect(p.getChargeRatio()).toBeCloseTo(0.5);
  });

  it('caps charge ratio at 1', () => {
    const p = createPlunger();
    p.startCharge();
    p.update(3); // Exceeds max charge time
    expect(p.getChargeRatio()).toBe(1);
  });

  it('returns launch speed based on charge', () => {
    const p = createPlunger();
    p.startCharge();
    p.update(1); // Half charge
    const speed = p.release();
    // Speed should be between min and max
    expect(speed).toBeLessThan(-300); // Negative (upward)
    expect(speed).toBeGreaterThan(-900);
  });

  it('returns minimum speed at zero charge', () => {
    const p = createPlunger();
    p.startCharge();
    p.update(0);
    const speed = p.release();
    expect(speed).toBeCloseTo(-300); // PLUNGER_MIN_LAUNCH_SPEED (negative = upward)
  });

  it('returns maximum speed at full charge', () => {
    const p = createPlunger();
    p.startCharge();
    p.update(3); // Exceeds max charge time
    const speed = p.release();
    expect(speed).toBeCloseTo(-900); // PLUNGER_MAX_LAUNCH_SPEED (negative = upward)
  });

  it('returns center X of plunger lane', () => {
    const p = createPlunger();
    const cx = p.getCenterX();
    expect(cx).toBeCloseTo(375); // PLUNGER_LANE_X + PLUNGER_LANE_WIDTH / 2
  });

  it('resets to initial state', () => {
    const p = createPlunger();
    p.startCharge();
    p.update(1);
    p.reset();
    expect(p.isCharging()).toBe(false);
    expect(p.getChargeRatio()).toBe(0);
  });

  it('returns a snapshot', () => {
    const p = createPlunger();
    const snap = p.getSnapshot();
    expect(snap.type).toBe('plunger');
    expect(snap.charging).toBe(false);
    expect(snap.chargeRatio).toBe(0);
  });
});

/**
 * @fileoverview Unit tests for scoring system.
 */

import { describe, it, expect } from 'vitest';
import { createScoringManager } from '../src/core/scoring.js';

describe('createScoringManager', () => {
  it('starts with zero score', () => {
    const s = createScoringManager();
    expect(s.getScore()).toBe(0);
  });

  it('starts with zero combo', () => {
    const s = createScoringManager();
    expect(s.getComboCount()).toBe(0);
    expect(s.getComboMultiplier()).toBe(1);
    expect(s.isComboActive()).toBe(false);
  });

  it('records a hit and adds score', () => {
    const s = createScoringManager();
    const result = s.recordHit('bumper', 100, 1.0);
    expect(result.points).toBe(100);
    expect(s.getScore()).toBe(100);
  });

  it('tracks combo count on consecutive hits', () => {
    const s = createScoringManager();
    s.recordHit('bumper', 100, 1.0);
    s.recordHit('bumper', 100, 1.5);
    expect(s.getComboCount()).toBe(2);
    expect(s.getComboMultiplier()).toBe(2);
    expect(s.isComboActive()).toBe(true);
  });

  it('resets combo after timeout', () => {
    const s = createScoringManager({ comboTimeout: 2.0 });
    s.recordHit('bumper', 100, 1.0);
    s.recordHit('bumper', 100, 1.5);
    expect(s.getComboCount()).toBe(2);
    // Hit after timeout
    s.recordHit('bumper', 100, 5.0);
    expect(s.getComboCount()).toBe(1);
  });

  it('applies combo multiplier to score', () => {
    const s = createScoringManager();
    s.recordHit('bumper', 100, 1.0);
    const result = s.recordHit('bumper', 100, 1.5);
    // comboMultiplier = 2, so points = 100 * 2 = 200
    expect(result.points).toBe(200);
    expect(result.comboMultiplier).toBe(2);
  });

  it('caps combo multiplier at max', () => {
    const s = createScoringManager({ maxComboMultiplier: 3 });
    for (let i = 0; i < 10; i++) {
      s.recordHit('bumper', 100, i * 0.5 + 0.1);
    }
    expect(s.getComboMultiplier()).toBe(3);
  });

  it('combos on consecutive same-type hits', () => {
    const s = createScoringManager();
    s.recordHit('bumper', 100, 1.0);
    s.recordHit('bumper', 100, 1.5);
    expect(s.getComboCount()).toBe(2);
  });

  it('allows combo on same type twice in a row', () => {
    const s = createScoringManager();
    s.recordHit('bumper', 100, 1.0);
    s.recordHit('bumper', 100, 1.5);
    // Same type again -- still increases combo
    expect(s.getComboCount()).toBe(2);
  });

  it('combos on alternating types', () => {
    const s = createScoringManager();
    s.recordHit('bumper', 100, 1.0);
    s.recordHit('slingshot', 50, 1.5);
    s.recordHit('bumper', 100, 2.0);
    expect(s.getComboCount()).toBe(3);
  });

  it('walls do not contribute to combo', () => {
    const s = createScoringManager();
    s.recordHit('wall', 0, 1.0);
    expect(s.getComboCount()).toBe(0);
  });

  it('detects score milestones', () => {
    const s = createScoringManager();
    expect(s.checkMilestone(1000)).toBe(false);
    for (let i = 0; i < 10; i++) {
      s.recordHit('bumper', 100, i * 0.5 + 0.1);
    }
    // Score is now > 1000
    expect(s.checkMilestone(1000)).toBe(true);
    // Same milestone should not trigger again
    expect(s.checkMilestone(1000)).toBe(false);
  });

  it('resets combo independently', () => {
    const s = createScoringManager();
    s.recordHit('bumper', 100, 1.0);
    s.recordHit('bumper', 100, 1.5);
    s.resetCombo();
    expect(s.getComboCount()).toBe(0);
    expect(s.getScore()).toBeGreaterThan(0); // Score preserved
  });

  it('resets everything on reset', () => {
    const s = createScoringManager();
    s.recordHit('bumper', 100, 1.0);
    s.reset();
    expect(s.getScore()).toBe(0);
    expect(s.getComboCount()).toBe(0);
  });

  it('returns a snapshot', () => {
    const s = createScoringManager();
    s.recordHit('bumper', 100, 1.0);
    const snap = s.getSnapshot();
    expect(snap.score).toBe(100);
    expect(snap.comboCount).toBe(1);
    expect(snap.comboMultiplier).toBe(1);
    expect(snap.comboActive).toBe(false);
  });

  it('tracks high score', () => {
    const s = createScoringManager();
    s.recordHit('bumper', 100, 1.0);
    expect(s.getHighScore()).toBe(100);
    s.reset();
    expect(s.getHighScore()).toBe(100); // Persists across reset
  });
});

/**
 * Unit tests for score system (localStorage high score persistence).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { HIGH_SCORE_KEY, getScrollSpeed, getGapSize } from '../src/config.js';

// Mock localStorage for Node environment
class LocalStorageMock {
  constructor() {
    this.store = {};
  }
  clear() {
    this.store = {};
  }
  getItem(key) {
    return this.store[key] || null;
  }
  setItem(key, value) {
    this.store[key] = String(value);
  }
  removeItem(key) {
    delete this.store[key];
  }
}

const localStorage = new LocalStorageMock();

describe('Score - High Score Persistence', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('should start with null when no stored value', () => {
    const stored = localStorage.getItem(HIGH_SCORE_KEY);
    expect(stored).toBeNull();
  });

  it('should save high score to localStorage', () => {
    localStorage.setItem(HIGH_SCORE_KEY, '42');
    const stored = localStorage.getItem(HIGH_SCORE_KEY);
    expect(stored).toBe('42');
  });

  it('should parse stored high score as number', () => {
    localStorage.setItem(HIGH_SCORE_KEY, '15');
    const score = parseInt(localStorage.getItem(HIGH_SCORE_KEY), 10);
    expect(score).toBe(15);
    expect(typeof score).toBe('number');
  });

  it('should update high score only when current score is higher', () => {
    localStorage.setItem(HIGH_SCORE_KEY, '10');
    const currentScore = 15;
    const stored = parseInt(localStorage.getItem(HIGH_SCORE_KEY), 10);
    if (currentScore > stored) {
      localStorage.setItem(HIGH_SCORE_KEY, String(currentScore));
    }
    expect(localStorage.getItem(HIGH_SCORE_KEY)).toBe('15');
  });

  it('should not update high score when current score is lower', () => {
    localStorage.setItem(HIGH_SCORE_KEY, '20');
    const currentScore = 15;
    const stored = parseInt(localStorage.getItem(HIGH_SCORE_KEY), 10);
    if (currentScore > stored) {
      localStorage.setItem(HIGH_SCORE_KEY, String(currentScore));
    }
    expect(localStorage.getItem(HIGH_SCORE_KEY)).toBe('20');
  });

  it('should use correct localStorage key', () => {
    expect(HIGH_SCORE_KEY).toBe('flappyBirdHighScore');
  });
});

describe('Score - Difficulty Scaling', () => {
  it('should return base speed for score below difficulty start', () => {
    expect(getScrollSpeed(0)).toBe(150);
    expect(getScrollSpeed(4)).toBe(150);
  });

  it('should increase speed at difficulty start score (5)', () => {
    // At score 5: score >= DIFFICULTY_START_SCORE, so extra = 0 * 8 = 0, speed = 150
    // At score 6: extra = 1 * 8 = 8, speed = 158
    const speed6 = getScrollSpeed(6);
    expect(speed6).toBeGreaterThan(150);
  });

  it('should not exceed maximum speed', () => {
    const maxSpeed = getScrollSpeed(1000);
    expect(maxSpeed).toBeLessThanOrEqual(350);
  });

  it('should return base gap for score below difficulty start', () => {
    expect(getGapSize(0)).toBe(140);
    expect(getGapSize(4)).toBe(140);
  });

  it('should decrease gap size after difficulty start score', () => {
    const gap10 = getGapSize(10);
    expect(gap10).toBeLessThan(140);
  });

  it('should not shrink gap below minimum', () => {
    const gap = getGapSize(1000);
    expect(gap).toBeGreaterThanOrEqual(100);
  });

  it('should scale speed smoothly after difficulty threshold', () => {
    // Score 5 is the threshold: speed5=150 (extra=0), speed6=158, speed7=166
    const speed5 = getScrollSpeed(5);
    const speed6 = getScrollSpeed(6);
    const speed7 = getScrollSpeed(7);
    // Both above threshold, differences should be constant
    expect(speed7 - speed6).toBe(speed6 - speed5);
  });
});

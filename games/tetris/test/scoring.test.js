/**
 * @fileoverview Unit tests for scoring and level system.
 */

import { describe, it, expect } from 'vitest';
import {
  calculateScore,
  calculateLevel,
  calculateSoftDropScore,
  calculateHardDropScore,
} from '../src/core/scoring.js';

describe('calculateScore', () => {
  it('should score 0 for clearing 0 lines', () => {
    expect(calculateScore(0, 1)).toBe(0);
  });

  it('should score 100 * level for 1 line', () => {
    expect(calculateScore(1, 1)).toBe(100);
    expect(calculateScore(1, 5)).toBe(500);
  });

  it('should score 300 * level for 2 lines', () => {
    expect(calculateScore(2, 1)).toBe(300);
    expect(calculateScore(2, 3)).toBe(900);
  });

  it('should score 500 * level for 3 lines', () => {
    expect(calculateScore(3, 1)).toBe(500);
    expect(calculateScore(3, 2)).toBe(1000);
  });

  it('should score 800 * level for 4 lines (Tetris)', () => {
    expect(calculateScore(4, 1)).toBe(800);
    expect(calculateScore(4, 10)).toBe(8000);
  });

  it('should return 0 for invalid line counts', () => {
    expect(calculateScore(-1, 1)).toBe(0);
    expect(calculateScore(5, 1)).toBe(0);
  });
});

describe('calculateLevel', () => {
  it('should start at level 1', () => {
    expect(calculateLevel(0)).toBe(1);
  });

  it('should stay at level 1 for first 9 lines', () => {
    expect(calculateLevel(9)).toBe(1);
  });

  it('should reach level 2 at 10 lines', () => {
    expect(calculateLevel(10)).toBe(2);
  });

  it('should reach level 3 at 20 lines', () => {
    expect(calculateLevel(20)).toBe(3);
  });

  it('should reach level 10 at 90 lines', () => {
    expect(calculateLevel(90)).toBe(10);
  });

  it('should reach level 15 at 140 lines', () => {
    expect(calculateLevel(140)).toBe(15);
  });
});

describe('calculateSoftDropScore', () => {
  it('should score 1 point per cell', () => {
    expect(calculateSoftDropScore(1)).toBe(1);
    expect(calculateSoftDropScore(5)).toBe(5);
    expect(calculateSoftDropScore(0)).toBe(0);
  });
});

describe('calculateHardDropScore', () => {
  it('should score 2 points per cell', () => {
    expect(calculateHardDropScore(1)).toBe(2);
    expect(calculateHardDropScore(10)).toBe(20);
    expect(calculateHardDropScore(0)).toBe(0);
  });
});

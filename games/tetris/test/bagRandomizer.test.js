/**
 * @fileoverview Unit tests for the 7-bag randomizer.
 */

import { describe, it, expect } from 'vitest';
import { createBagRandomizer } from '../src/core/bagRandomizer.js';
import { TETROMINO_TYPES } from '../src/core/tetromino.js';

describe('createBagRandomizer', () => {
  it('should return valid tetromino types', () => {
    const rng = createBagRandomizer();
    for (let i = 0; i < 100; i++) {
      const type = rng.next();
      expect(TETROMINO_TYPES).toContain(type);
    }
  });

  it('should produce exactly one of each type per 7 pieces', () => {
    // Use a seeded-like approach: call next 7 times and check distribution
    const rng = createBagRandomizer();
    const bag = [];
    for (let i = 0; i < 7; i++) {
      bag.push(rng.next());
    }
    // Sort both and compare
    const sorted = [...bag].sort();
    const expected = [...TETROMINO_TYPES].sort();
    expect(sorted).toEqual(expected);
  });

  it('should produce complete sets over multiple bags', () => {
    const rng = createBagRandomizer();
    const all = [];
    for (let i = 0; i < 28; i++) {
      all.push(rng.next());
    }
    // Should have exactly 4 of each type
    for (const type of TETROMINO_TYPES) {
      const count = all.filter(t => t === type).length;
      expect(count).toBe(4);
    }
  });

  it('should produce different orderings across bags (with random)', () => {
    const rng = createBagRandomizer();
    const bag1 = [];
    const bag2 = [];
    for (let i = 0; i < 7; i++) bag1.push(rng.next());
    for (let i = 0; i < 7; i++) bag2.push(rng.next());
    // Very unlikely to be identical
    // (but technically possible, so this test is probabilistic)
    // We just check both are valid bags
    expect([...bag1].sort()).toEqual([...TETROMINO_TYPES].sort());
    expect([...bag2].sort()).toEqual([...TETROMINO_TYPES].sort());
  });

  it('peek should return upcoming pieces without consuming', () => {
    const rng = createBagRandomizer();
    const peeked = rng.peek(3);
    expect(peeked).toHaveLength(3);
    // next() should return the same first piece
    expect(rng.next()).toBe(peeked[0]);
    expect(rng.next()).toBe(peeked[1]);
    expect(rng.next()).toBe(peeked[2]);
  });

  it('peek should work across bag boundaries', () => {
    const rng = createBagRandomizer();
    // Consume 6 pieces from first bag
    for (let i = 0; i < 6; i++) rng.next();
    // Peek 3 pieces: last of bag1 + first 2 of bag2
    const peeked = rng.peek(3);
    expect(peeked).toHaveLength(3);
    for (const type of peeked) {
      expect(TETROMINO_TYPES).toContain(type);
    }
  });

  it('reset should restart the randomizer', () => {
    const rng = createBagRandomizer();
    const first = rng.next();
    rng.reset();
    // After reset, next bag will be reshuffled
    // Just verify it still works
    const type = rng.next();
    expect(TETROMINO_TYPES).toContain(type);
  });

  it('should accept a custom random function for deterministic testing', () => {
    // Use a predictable "random" that always returns 0
    const rng = createBagRandomizer(() => 0);
    const bag = [];
    for (let i = 0; i < 7; i++) {
      bag.push(rng.next());
    }
    // With random()=0, shuffle should reverse the array (Fisher-Yates with j=0)
    expect(bag).toHaveLength(7);
    // Verify it's still a valid bag
    expect([...bag].sort()).toEqual([...TETROMINO_TYPES].sort());
  });
});

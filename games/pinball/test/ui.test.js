/**
 * @fileoverview Unit tests for UI manager.
 */

import { describe, it, expect } from 'vitest';
import { createUI } from '../src/ui.js';

describe('createUI', () => {
  it('creates a UI manager with init and update methods', () => {
    const ui = createUI();
    expect(typeof ui.init).toBe('function');
    expect(typeof ui.update).toBe('function');
  });

  it('init does not throw without DOM', () => {
    const ui = createUI();
    expect(() => ui.init()).not.toThrow();
  });

  it('update does not throw without DOM elements', () => {
    const ui = createUI();
    expect(() => ui.update({
      score: 100,
      highScore: 200,
      ballsRemaining: 3,
      currentLevel: 1,
      comboActive: false,
      comboMultiplier: 1,
    })).not.toThrow();
  });

  it('update handles all snapshot fields', () => {
    const ui = createUI();
    expect(() => ui.update({
      score: 1000,
      highScore: 5000,
      ballsRemaining: 2,
      currentLevel: 3,
      comboActive: true,
      comboMultiplier: 4,
    })).not.toThrow();
  });
});

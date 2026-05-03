/**
 * @fileoverview Tests for UI panel manager.
 */

import { describe, it, expect, vi } from 'vitest';
import { createUI } from '../src/ui.js';

describe('ui', () => {
  it('should create a UI manager', () => {
    const ui = createUI();
    expect(ui).toBeDefined();
    expect(typeof ui.init).toBe('function');
    expect(typeof ui.update).toBe('function');
  });

  it('should not throw on init without DOM', () => {
    const ui = createUI();
    expect(() => ui.init()).not.toThrow();
  });

  it('should not throw on update without DOM', () => {
    const ui = createUI();
    ui.init();
    const snapshot = {
      score: 100,
      highScore: 500,
      level: 2,
      lives: 3,
    };
    expect(() => ui.update(snapshot)).not.toThrow();
  });

  it('should handle zero lives', () => {
    const ui = createUI();
    ui.init();
    const snapshot = {
      score: 0,
      highScore: 0,
      level: 1,
      lives: 0,
    };
    expect(() => ui.update(snapshot)).not.toThrow();
  });
});

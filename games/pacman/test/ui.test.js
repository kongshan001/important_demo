/**
 * @fileoverview Tests for UI panel manager.
 * Uses mocked DOM elements to verify score, high score, lives, and level updates.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createUI } from '../src/ui.js';
import { UI_TEXT, RENDER, STORAGE } from '../src/config.js';

/**
 * Create a mock document with configurable element IDs.
 */
function createMockDocument(elements = {}) {
  return {
    getElementById: vi.fn((id) => elements[id] || null),
    createElement: vi.fn((tag) => ({
      textContent: '',
      style: {},
      tagName: tag.toUpperCase(),
    })),
  };
}

describe('ui', () => {
  let ui;
  let mockElements;

  beforeEach(() => {
    mockElements = {
      'score-count': { textContent: '' },
      'high-score-count': { textContent: '' },
      'lives-count': {
        textContent: '',
        firstChild: null,
        children: [],
        appendChild: vi.fn(),
        removeChild: vi.fn(function (child) {
          this.firstChild = null;
        }),
        get firstChild() {
          return this._children.length > 0 ? this._children[0] : null;
        },
        _children: [],
      },
      'level-name': { textContent: '' },
    };

    // Make lives-count behave like a real DOM node
    const livesEl = mockElements['lives-count'];
    livesEl._children = [];
    livesEl.removeChild = vi.fn(function (child) {
      this._children = this._children.filter((c) => c !== child);
    });
    livesEl.appendChild = vi.fn(function (child) {
      this._children.push(child);
    });
    Object.defineProperty(livesEl, 'firstChild', {
      get() { return livesEl._children.length > 0 ? livesEl._children[0] : null; },
      configurable: true,
    });

    vi.stubGlobal('document', createMockDocument(mockElements));
    ui = createUI();
    ui.init();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('init', () => {
    it('should initialize DOM element references', () => {
      expect(document.getElementById).toHaveBeenCalledWith('score-count');
      expect(document.getElementById).toHaveBeenCalledWith('high-score-count');
      expect(document.getElementById).toHaveBeenCalledWith('lives-count');
      expect(document.getElementById).toHaveBeenCalledWith('level-name');
    });
  });

  describe('update', () => {
    it('should update score display', () => {
      ui.update({ state: { score: 1500, lives: 3, level: 1 } });
      expect(mockElements['score-count'].textContent).toBe('1500');
    });

    it('should update level display', () => {
      ui.update({ state: { score: 0, lives: 3, level: 3 } });
      expect(mockElements['level-name'].textContent).toBe(`${UI_TEXT.LEVEL_LABEL} 3`);
    });

    it('should update lives display with correct number of icons', () => {
      ui.update({ state: { score: 0, lives: 2, level: 1 } });
      expect(mockElements['lives-count'].appendChild).toHaveBeenCalledTimes(2);
    });

    it('should render zero lives correctly', () => {
      ui.update({ state: { score: 0, lives: 0, level: 1 } });
      expect(mockElements['lives-count'].appendChild).toHaveBeenCalledTimes(0);
    });

    it('should handle null snapshot gracefully', () => {
      expect(() => ui.update(null)).not.toThrow();
    });

    it('should handle snapshot without state gracefully', () => {
      expect(() => ui.update({})).not.toThrow();
    });

    it('should set high score text to max of current and stored', () => {
      // Stub localStorage
      vi.stubGlobal('localStorage', {
        getItem: vi.fn(() => '500'),
        setItem: vi.fn(),
      });

      ui.update({ state: { score: 1000, lives: 3, level: 1 } });
      expect(mockElements['high-score-count'].textContent).toBe('1000');
      expect(localStorage.setItem).toHaveBeenCalledWith(STORAGE.HIGH_SCORE_KEY, '1000');
    });

    it('should keep stored high score if current is lower', () => {
      vi.stubGlobal('localStorage', {
        getItem: vi.fn(() => '2000'),
        setItem: vi.fn(),
      });

      ui.update({ state: { score: 500, lives: 3, level: 1 } });
      expect(mockElements['high-score-count'].textContent).toBe('2000');
      expect(localStorage.setItem).not.toHaveBeenCalled();
    });

    it('should create life icons with pacman color', () => {
      ui.update({ state: { score: 0, lives: 1, level: 1 } });
      const calls = mockElements['lives-count'].appendChild.mock.calls;
      expect(calls.length).toBe(1);
      expect(calls[0][0].style.color).toBe(RENDER.PACMAN_COLOR);
    });

    it('should clear existing lives before re-rendering', () => {
      // First update with 3 lives
      ui.update({ state: { score: 0, lives: 3, level: 1 } });
      const removeCallsAfterFirst = mockElements['lives-count'].removeChild.mock.calls.length;

      // Second update with 1 life
      ui.update({ state: { score: 0, lives: 1, level: 1 } });
      // removeChild should have been called to clear old icons
      expect(mockElements['lives-count'].removeChild.mock.calls.length).toBeGreaterThan(removeCallsAfterFirst);
    });
  });

  describe('getHighScore', () => {
    it('should return parsed high score from localStorage', () => {
      vi.stubGlobal('localStorage', {
        getItem: vi.fn(() => '7500'),
        setItem: vi.fn(),
      });
      const ui2 = createUI();
      expect(ui2.getHighScore()).toBe(7500);
    });

    it('should return 0 when localStorage is empty', () => {
      vi.stubGlobal('localStorage', {
        getItem: vi.fn(() => null),
        setItem: vi.fn(),
      });
      const ui2 = createUI();
      expect(ui2.getHighScore()).toBe(0);
    });

    it('should return 0 when localStorage throws', () => {
      vi.stubGlobal('localStorage', {
        getItem: vi.fn(() => { throw new Error('denied'); }),
        setItem: vi.fn(),
      });
      const ui2 = createUI();
      expect(ui2.getHighScore()).toBe(0);
    });
  });

  describe('setHighScore', () => {
    it('should persist score to localStorage', () => {
      vi.stubGlobal('localStorage', {
        getItem: vi.fn(() => '0'),
        setItem: vi.fn(),
      });
      const ui2 = createUI();
      ui2.setHighScore(3000);
      expect(localStorage.setItem).toHaveBeenCalledWith(STORAGE.HIGH_SCORE_KEY, '3000');
    });

    it('should handle localStorage errors gracefully', () => {
      vi.stubGlobal('localStorage', {
        getItem: vi.fn(() => '0'),
        setItem: vi.fn(() => { throw new Error('denied'); }),
      });
      const ui2 = createUI();
      expect(() => ui2.setHighScore(500)).not.toThrow();
    });
  });

  describe('element null safety', () => {
    it('should not crash when score element is missing', () => {
      const emptyDoc = createMockDocument({});
      vi.stubGlobal('document', emptyDoc);
      const ui2 = createUI();
      ui2.init();
      expect(() => ui2.update({ state: { score: 100, lives: 3, level: 1 } })).not.toThrow();
    });
  });
});

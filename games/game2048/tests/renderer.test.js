'use strict';

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { GRID_SIZE, GameState } from '../js/config.js';

/**
 * Helper: create a minimal mock classList.
 */
function createMockClassList() {
  const classes = new Set();
  return {
    add(c) { classes.add(c); },
    remove(c) { classes.delete(c); },
    contains(c) { return classes.has(c); },
    _classes: classes,
  };
}

/**
 * Create a mock container that tracks child elements properly.
 */
function createMockContainer() {
  const children = [];
  return {
    get innerHTML() { return ''; },
    set innerHTML(val) { children.length = 0; },
    appendChild(el) { children.push(el); },
    querySelectorAll(selector) {
      if (selector === '.tile') return children.filter(c => c._isTile === true);
      return [];
    },
    querySelector(selector) {
      if (selector === '#overlay-message') return { textContent: '' };
      if (selector === '#overlay-btn') return { textContent: '', classList: createMockClassList() };
      return null;
    },
    classList: createMockClassList(),
    _children: children,
  };
}

/**
 * Create a mock DOM element.
 */
function createMockElement() {
  const el = {
    className: '',
    classList: createMockClassList(),
    dataset: {},
    textContent: '',
    style: {},
    setAttribute: vi.fn(),
    _isTile: false,
    remove() {},
  };
  const origAdd = el.classList.add.bind(el.classList);
  el.classList.add = function(cls) {
    origAdd(cls);
    if (cls === 'tile') el._isTile = true;
  };
  return el;
}

/**
 * Find a tile element in container children by dataset id (loose comparison).
 */
function findTileById(containerChildren, id) {
  return containerChildren.find(c => c.dataset && c.dataset.id == id); // eslint-disable-line eqeqeq
}

describe('renderer', () => {
  let savedDoc;
  let savedGCS;

  beforeEach(() => {
    savedDoc = globalThis.document;
    savedGCS = globalThis.getComputedStyle;

    globalThis.document = {
      documentElement: {},
      createElement: () => createMockElement(),
    };
    globalThis.getComputedStyle = vi.fn(() => ({
      getPropertyValue(varName) {
        const vars = {
          '--cell-size': '80px',
          '--cell-gap': '8px',
          '--grid-padding': '10px',
        };
        return vars[varName] || '';
      },
    }));

    // Force module re-import
    vi.resetModules();
  });

  afterEach(() => {
    globalThis.document = savedDoc;
    globalThis.getComputedStyle = savedGCS;
    vi.restoreAllMocks();
  });

  async function getRenderer() {
    const { createRenderer } = await import('../js/renderer.js');
    return { createRenderer };
  }

  describe('createRenderer', () => {
    it('should export a createRenderer function', async () => {
      const mod = await getRenderer();
      expect(typeof mod.createRenderer).toBe('function');
    });

    it('should return an object with all render methods', async () => {
      const { createRenderer } = await getRenderer();
      const container = createMockContainer();
      const overlay = createMockContainer();
      const renderer = createRenderer(container, overlay, {}, {});
      expect(typeof renderer.render).toBe('function');
      expect(typeof renderer.renderGrid).toBe('function');
      expect(typeof renderer.renderOverlay).toBe('function');
      expect(typeof renderer.updateScoreDisplay).toBe('function');
      expect(typeof renderer.showScoreIncrement).toBe('function');
      expect(typeof renderer.createBackgroundCells).toBe('function');
    });

    it('should create 16 background cells on createBackgroundCells', async () => {
      const { createRenderer } = await getRenderer();
      const container = createMockContainer();
      const overlay = createMockContainer();
      const renderer = createRenderer(container, overlay, {}, {});
      renderer.createBackgroundCells();
      expect(container._children.length).toBe(GRID_SIZE * GRID_SIZE);
    });
  });

  describe('tile positioning with CSS variables', () => {
    it('should position tiles using default values when CSS variables are unavailable', async () => {
      globalThis.getComputedStyle = vi.fn(() => ({
        getPropertyValue() { return ''; },
      }));
      vi.resetModules();

      const { createRenderer } = await getRenderer();
      const container = createMockContainer();
      const overlay = createMockContainer();
      const renderer = createRenderer(container, overlay, {}, {});

      renderer.createBackgroundCells();

      const gameState = {
        status: GameState.PLAYING,
        score: 0,
        bestScore: 0,
        grid: Array.from({ length: 4 }, () => Array(4).fill(null)),
      };
      gameState.grid[0][0] = { id: 1, value: 2, row: 0, col: 0 };

      renderer.renderGrid(gameState);

      // Default: top = 10, left = 10
      const tileEl = findTileById(container._children, '1');
      expect(tileEl).toBeDefined();
      expect(tileEl.style.top).toBe('10px');
      expect(tileEl.style.left).toBe('10px');
    });

    it('should position tiles using responsive CSS variable values (480px breakpoint)', async () => {
      globalThis.getComputedStyle = vi.fn(() => ({
        getPropertyValue(varName) {
          const vars = {
            '--cell-size': '65px',
            '--cell-gap': '6px',
            '--grid-padding': '8px',
          };
          return vars[varName] || '';
        },
      }));
      vi.resetModules();

      const { createRenderer } = await getRenderer();
      const container = createMockContainer();
      const overlay = createMockContainer();
      const renderer = createRenderer(container, overlay, {}, {});

      renderer.createBackgroundCells();

      const gameState = {
        status: GameState.PLAYING,
        score: 0,
        bestScore: 0,
        grid: Array.from({ length: 4 }, () => Array(4).fill(null)),
      };
      gameState.grid[2][3] = { id: 5, value: 4, row: 2, col: 3 };

      renderer.renderGrid(gameState);

      // top = 8 + 2*(65+6) = 150, left = 8 + 3*(65+6) = 221
      const tileEl = findTileById(container._children, '5');
      expect(tileEl).toBeDefined();
      expect(tileEl.style.top).toBe('150px');
      expect(tileEl.style.left).toBe('221px');
    });

    it('should position tiles at row 3 col 3 correctly with defaults', async () => {
      globalThis.getComputedStyle = vi.fn(() => ({
        getPropertyValue() { return ''; },
      }));
      vi.resetModules();

      const { createRenderer } = await getRenderer();
      const container = createMockContainer();
      const overlay = createMockContainer();
      const renderer = createRenderer(container, overlay, {}, {});

      renderer.createBackgroundCells();

      const gameState = {
        status: GameState.PLAYING,
        score: 0,
        bestScore: 0,
        grid: Array.from({ length: 4 }, () => Array(4).fill(null)),
      };
      gameState.grid[3][3] = { id: 10, value: 8, row: 3, col: 3 };

      renderer.renderGrid(gameState);

      // top = 10 + 3*(80+8) = 274, left = 274
      const tileEl = findTileById(container._children, '10');
      expect(tileEl).toBeDefined();
      expect(tileEl.style.top).toBe('274px');
      expect(tileEl.style.left).toBe('274px');
    });

    it('should position tiles at row 3 col 3 correctly with 360px breakpoint values', async () => {
      globalThis.getComputedStyle = vi.fn(() => ({
        getPropertyValue(varName) {
          const vars = {
            '--cell-size': '55px',
            '--cell-gap': '5px',
            '--grid-padding': '6px',
          };
          return vars[varName] || '';
        },
      }));
      vi.resetModules();

      const { createRenderer } = await getRenderer();
      const container = createMockContainer();
      const overlay = createMockContainer();
      const renderer = createRenderer(container, overlay, {}, {});

      renderer.createBackgroundCells();

      const gameState = {
        status: GameState.PLAYING,
        score: 0,
        bestScore: 0,
        grid: Array.from({ length: 4 }, () => Array(4).fill(null)),
      };
      gameState.grid[3][3] = { id: 20, value: 16, row: 3, col: 3 };

      renderer.renderGrid(gameState);

      // top = 6 + 3*(55+5) = 186, left = 186
      const tileEl = findTileById(container._children, '20');
      expect(tileEl).toBeDefined();
      expect(tileEl.style.top).toBe('186px');
      expect(tileEl.style.left).toBe('186px');
    });
  });

  describe('merged tile animation class', () => {
    it('should add tile-merged class for tiles in mergedIds', async () => {
      const { createRenderer } = await getRenderer();
      const container = createMockContainer();
      const overlay = createMockContainer();
      const renderer = createRenderer(container, overlay, {}, {});

      renderer.createBackgroundCells();

      const gameState = {
        status: GameState.PLAYING,
        score: 4,
        bestScore: 4,
        grid: Array.from({ length: 4 }, () => Array(4).fill(null)),
      };
      gameState.grid[0][0] = { id: 1, value: 4, row: 0, col: 0 };

      const mergedIds = new Set([1]);
      renderer.renderGrid(gameState, mergedIds, new Set());

      const tileEl = findTileById(container._children, '1');
      expect(tileEl).toBeDefined();
      expect(tileEl.classList._classes.has('tile-merged')).toBe(true);
    });

    it('should NOT add tile-merged class for tiles NOT in mergedIds', async () => {
      const { createRenderer } = await getRenderer();
      const container = createMockContainer();
      const overlay = createMockContainer();
      const renderer = createRenderer(container, overlay, {}, {});

      renderer.createBackgroundCells();

      const gameState = {
        status: GameState.PLAYING,
        score: 0,
        bestScore: 0,
        grid: Array.from({ length: 4 }, () => Array(4).fill(null)),
      };
      gameState.grid[0][0] = { id: 2, value: 2, row: 0, col: 0 };

      renderer.renderGrid(gameState, new Set(), new Set([2]));

      const tileEl = findTileById(container._children, '2');
      expect(tileEl).toBeDefined();
      expect(tileEl.classList._classes.has('tile-merged')).toBe(false);
      expect(tileEl.classList._classes.has('tile-new')).toBe(true);
    });

    it('should apply both tile-merged and tile-new for correct tiles in a merge+spawn scenario', async () => {
      const { createRenderer } = await getRenderer();
      const container = createMockContainer();
      const overlay = createMockContainer();
      const renderer = createRenderer(container, overlay, {}, {});

      renderer.createBackgroundCells();

      const gameState = {
        status: GameState.PLAYING,
        score: 4,
        bestScore: 4,
        grid: Array.from({ length: 4 }, () => Array(4).fill(null)),
      };
      gameState.grid[0][0] = { id: 1, value: 4, row: 0, col: 0 };
      gameState.grid[2][3] = { id: 3, value: 2, row: 2, col: 3 };

      renderer.renderGrid(gameState, new Set([1]), new Set([3]));

      const mergedEl = findTileById(container._children, '1');
      const newEl = findTileById(container._children, '3');

      expect(mergedEl).toBeDefined();
      expect(newEl).toBeDefined();
      expect(mergedEl.classList._classes.has('tile-merged')).toBe(true);
      expect(mergedEl.classList._classes.has('tile-new')).toBe(false);
      expect(newEl.classList._classes.has('tile-new')).toBe(true);
      expect(newEl.classList._classes.has('tile-merged')).toBe(false);
    });
  });
});

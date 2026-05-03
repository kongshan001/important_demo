'use strict';

/**
 * DOM-based renderer module for 2048.
 * Uses CSS Grid for layout and CSS transitions for animations.
 * @module renderer
 */

import {
  GRID_SIZE,
  ANIMATION_DURATION,
  TILE_COLORS,
  TILE_DEFAULT_STYLE,
  GameState,
} from './config.js';

/**
 * Read a numeric CSS custom property value from the document root.
 * Falls back to the provided default if the variable is not set or cannot be parsed.
 * @param {string} varName - CSS variable name including -- prefix.
 * @param {number} defaultVal - Fallback value.
 * @returns {number}
 */
function getCSSVar(varName, defaultVal) {
  try {
    const val = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
    const parsed = parseFloat(val);
    return isNaN(parsed) ? defaultVal : parsed;
  } catch {
    return defaultVal;
  }
}

/** Default cell metrics (used when CSS variables are unavailable, e.g. in tests) */
const DEFAULT_CELL_SIZE = 80;
const DEFAULT_CELL_GAP = 8;
const DEFAULT_GRID_PADDING = 10;

/**
 * Create a renderer instance bound to a DOM container.
 * @param {HTMLElement} containerEl - The grid container element.
 * @param {HTMLElement} overlayEl - The overlay element.
 * @param {HTMLElement} scoreEl - The score display element.
 * @param {HTMLElement} bestScoreEl - The best score display element.
 * @returns {{ render: Function, renderGrid: Function, renderOverlay: Function, updateScoreDisplay: Function, showScoreIncrement: Function, createBackgroundCells: Function }}
 */
export function createRenderer(containerEl, overlayEl, scoreEl, bestScoreEl) {
  let previousTiles = new Map(); // tile id -> DOM element (for animation tracking)

  /**
   * Read the current cell metrics from CSS custom properties.
   * Called each render to ensure values match responsive breakpoints.
   * @returns {{ cellSize: number, cellGap: number, gridPadding: number }}
   */
  function getCellMetrics() {
    return {
      cellSize: getCSSVar('--cell-size', DEFAULT_CELL_SIZE),
      cellGap: getCSSVar('--cell-gap', DEFAULT_CELL_GAP),
      gridPadding: getCSSVar('--grid-padding', DEFAULT_GRID_PADDING),
    };
  }

  /**
   * Create the 16 background cells in the grid container.
   */
  function createBackgroundCells() {
    containerEl.innerHTML = '';
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.setAttribute('aria-label', `Empty cell ${r},${c}`);
        containerEl.appendChild(cell);
      }
    }
  }

  /**
   * Get the style (bg color, text color, font size) for a tile value.
   * @param {number} value - Tile value.
   * @returns {{ bg: string, color: string, fontSize: string }}
   */
  function getTileStyle(value) {
    return TILE_COLORS[value] || TILE_DEFAULT_STYLE;
  }

  /**
   * Create a tile DOM element.
   * @param {{ id: number, value: number, row: number, col: number }} tile
   * @param {boolean} isNew - Whether this tile was just spawned.
   * @param {boolean} isMerged - Whether this tile was created from a merge.
   * @returns {HTMLElement}
   */
  function createTileElement(tile, isNew = false, isMerged = false) {
    const el = document.createElement('div');
    const style = getTileStyle(tile.value);
    const { cellSize, cellGap, gridPadding } = getCellMetrics();

    el.className = 'tile';
    if (isNew) el.classList.add('tile-new');
    if (isMerged) el.classList.add('tile-merged');

    el.dataset.id = tile.id;
    el.dataset.value = tile.value;
    el.textContent = tile.value;
    el.setAttribute('aria-label', `Tile ${tile.value} at row ${tile.row}, column ${tile.col}`);

    // Position absolutely using top/left (for CSS transition animation)
    const top = gridPadding + tile.row * (cellSize + cellGap);
    const left = gridPadding + tile.col * (cellSize + cellGap);
    el.style.top = `${top}px`;
    el.style.left = `${left}px`;

    // Apply value-specific styles
    el.style.backgroundColor = style.bg;
    el.style.color = style.color;
    el.style.fontSize = style.fontSize;

    return el;
  }

  /**
   * Render the entire game grid.
   * @param {Object} gameState - The current game state.
   * @param {Set<number>} mergedIds - Set of tile IDs that were just merged.
   * @param {Set<number>} newIds - Set of tile IDs that are newly spawned.
   */
  function renderGrid(gameState, mergedIds = new Set(), newIds = new Set()) {
    // Remove old tile elements (keep background cells)
    const oldTiles = containerEl.querySelectorAll('.tile');
    oldTiles.forEach(el => el.remove());

    // Create tile elements for all non-null cells
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const tile = gameState.grid[r][c];
        if (tile !== null) {
          const isMerged = mergedIds.has(tile.id);
          const isNew = newIds.has(tile.id);
          const el = createTileElement(tile, isNew, isMerged);
          containerEl.appendChild(el);
        }
      }
    }
  }

  /**
   * Render the overlay based on game state.
   * @param {Object} gameState - The current game state.
   */
  function renderOverlay(gameState) {
    const messageEl = overlayEl.querySelector('#overlay-message');
    const btnEl = overlayEl.querySelector('#overlay-btn');

    switch (gameState.status) {
      case GameState.IDLE:
        overlayEl.classList.remove('hidden');
        messageEl.textContent = 'Press any arrow key to start';
        btnEl.classList.add('hidden');
        break;
      case GameState.PLAYING:
        overlayEl.classList.add('hidden');
        break;
      case GameState.PAUSED:
        overlayEl.classList.remove('hidden');
        messageEl.textContent = 'Paused';
        btnEl.textContent = 'Resume';
        btnEl.classList.remove('hidden');
        break;
      case GameState.WON:
        overlayEl.classList.remove('hidden');
        messageEl.textContent = 'You Win!';
        btnEl.textContent = 'Keep Going';
        btnEl.classList.remove('hidden');
        break;
      case GameState.GAME_OVER:
        overlayEl.classList.remove('hidden');
        messageEl.textContent = `Game Over! Score: ${gameState.score}`;
        btnEl.textContent = 'Try Again';
        btnEl.classList.remove('hidden');
        break;
    }
  }

  /**
   * Update the score displays.
   * @param {number} score - Current score.
   * @param {number} bestScore - Best score.
   */
  function updateScoreDisplay(score, bestScore) {
    if (scoreEl) scoreEl.textContent = score;
    if (bestScoreEl) bestScoreEl.textContent = bestScore;
  }

  /**
   * Show a score increment animation ("+N" floating up and fading out).
   * @param {number} value - The score increment to display.
   */
  function showScoreIncrement(value) {
    if (value <= 0) return;

    const increment = document.createElement('div');
    increment.className = 'score-increment';
    increment.textContent = `+${value}`;

    // Position near the score display
    if (scoreEl) {
      scoreEl.parentElement.appendChild(increment);
    }

    // Remove after animation
    setTimeout(() => {
      increment.remove();
    }, 600);
  }

  /**
   * Full render pass.
   * @param {Object} gameState - The current game state.
   * @param {Object} options - Optional: { mergedIds, newIds, scoreGained }.
   */
  function render(gameState, options = {}) {
    renderGrid(gameState, options.mergedIds, options.newIds);
    renderOverlay(gameState);
    updateScoreDisplay(gameState.score, gameState.bestScore);
    if (options.scoreGained) {
      showScoreIncrement(options.scoreGained);
    }
  }

  return {
    render,
    renderGrid,
    renderOverlay,
    updateScoreDisplay,
    showScoreIncrement,
    createBackgroundCells,
  };
}

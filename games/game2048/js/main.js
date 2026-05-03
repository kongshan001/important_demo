'use strict';

/**
 * Main entry point for the 2048 game.
 * Wires up all modules: state, renderer, input.
 * The game is event-driven (not requestAnimationFrame-based) since 2048 is turn-based.
 * @module main
 */

import { ANIMATION_DURATION, GameState } from './config.js';
import { createRenderer } from './renderer.js';
import { createGameState, startGame, performMove, undo, continueAfterWin, togglePause, saveBestScore, loadBestScore } from './state.js';
import { initKeyboardInput, initTouchSwipe, initVirtualButtons, initOverlayInput } from './input.js';
import { spawnRandomTile } from './state.js';

// --- DOM references ---
const gridContainer = document.getElementById('grid-container');
const overlayEl = document.getElementById('overlay');
const scoreEl = document.getElementById('score');
const bestScoreEl = document.getElementById('best-score');
const overlayBtn = document.getElementById('overlay-btn');
const btnUndo = document.getElementById('btn-undo');
const btnNew = document.getElementById('btn-new');
const btnUp = document.getElementById('btn-up');
const btnDown = document.getElementById('btn-down');
const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');
const gridWrapper = document.getElementById('grid-wrapper');

// --- Game state ---
const gameState = createGameState();
const renderer = createRenderer(gridContainer, overlayEl, scoreEl, bestScoreEl);
let inputLocked = false;
let lastSpawnedId = null;
let lastMergedIds = new Set();

/**
 * Lock input during animation, then unlock.
 */
function lockInput() {
  inputLocked = true;
  setTimeout(() => {
    inputLocked = false;
  }, ANIMATION_DURATION + 20);
}

/**
 * Handle a direction input from any source.
 * @param {string} direction
 */
function handleDirection(direction) {
  if (inputLocked) return;

  // If IDLE, start the game first
  if (gameState.status === GameState.IDLE) {
    startGame(gameState);
    renderer.render(gameState);
    lockInput();
    return;
  }

  if (gameState.status !== GameState.PLAYING) return;

  // Record which tile IDs exist before move (to detect new/merged)
  const idsBefore = new Set();
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (gameState.grid[r][c]) idsBefore.add(gameState.grid[r][c].id);
    }
  }

  const result = performMove(gameState, direction);

  if (result.moved) {
    // Determine newly spawned tile IDs
    const newIds = new Set();

    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const tile = gameState.grid[r][c];
        if (tile && !idsBefore.has(tile.id)) {
          newIds.add(tile.id);
        }
      }
    }

    renderer.render(gameState, {
      mergedIds: result.mergedIds,
      newIds,
      scoreGained: result.scoreGained,
    });

    lockInput();

    // Handle win/game over after animation
    if (result.won || result.gameOver) {
      setTimeout(() => {
        renderer.renderOverlay(gameState);
      }, ANIMATION_DURATION + 50);
    }
  }
}

/**
 * Handle undo action.
 */
function handleUndo() {
  if (inputLocked) return;
  if (gameState.status !== GameState.PLAYING) return;

  const didUndo = undo(gameState);
  if (didUndo) {
    renderer.render(gameState);
  }
}

/**
 * Handle space key (pause/resume).
 */
function handleSpace() {
  if (gameState.status === GameState.IDLE) {
    startGame(gameState);
    renderer.render(gameState);
    lockInput();
    return;
  }
  togglePause(gameState);
  renderer.renderOverlay(gameState);
}

/**
 * Handle escape key (same as space for pause).
 */
function handleEscape() {
  handleSpace();
}

/**
 * Handle overlay button click.
 */
function handleOverlayAction() {
  if (gameState.status === GameState.IDLE) {
    startGame(gameState);
    renderer.render(gameState);
    lockInput();
  } else if (gameState.status === GameState.PAUSED) {
    togglePause(gameState);
    renderer.render(gameState);
  } else if (gameState.status === GameState.WON) {
    continueAfterWin(gameState);
    renderer.render(gameState);
  } else if (gameState.status === GameState.GAME_OVER) {
    startGame(gameState);
    renderer.render(gameState);
    lockInput();
  }
}

/**
 * Start a new game (from New Game button).
 */
function handleNewGame() {
  startGame(gameState);
  renderer.render(gameState);
  lockInput();
}

// --- Initialize ---

// Create background cells
renderer.createBackgroundCells();

// Initial render
renderer.render(gameState);

// Load best score display
gameState.bestScore = loadBestScore();
renderer.updateScoreDisplay(gameState.score, gameState.bestScore);

// --- Bind inputs ---

const cleanupKeyboard = initKeyboardInput({
  onDirection: handleDirection,
  onSpace: handleSpace,
  onEscape: handleEscape,
  onUndo: handleUndo,
});

const cleanupSwipe = initTouchSwipe(gridWrapper, {
  onDirection: handleDirection,
});

const cleanupButtons = initVirtualButtons(
  { up: btnUp, down: btnDown, left: btnLeft, right: btnRight },
  { onDirection: handleDirection }
);

const cleanupOverlay = initOverlayInput(overlayBtn, {
  onOverlayAction: handleOverlayAction,
});

// Undo and New Game buttons
btnUndo.addEventListener('click', handleUndo);
btnNew.addEventListener('click', handleNewGame);

// --- Responsive scaling ---
// No JS resize handler needed: tile positions are now read from CSS variables
// on every render call, so responsive breakpoints are automatically respected.
// dpad visibility is handled entirely by CSS media queries.

/**
 * @fileoverview Main entry point for Tic-Tac-Toe game.
 * Initializes all subsystems and runs the game loop.
 */

import {
  GAME_STATE,
  GAME_MODE,
  AI_THINK_DELAY,
  WIN_LINE_ANIM_DURATION,
} from './config.js';
import { createRenderer } from './renderer.js';
import { createInputManager } from './input.js';
import { createUIManager } from './ui.js';
import {
  createInitialState,
  startGame,
  processMove,
  processAIMove,
  processUndo,
  goToModeSelect,
  clearScores,
  updateParticlesState,
  updateWinLineProgress,
} from './core/game.js';
import { updateParticles, removeDeadParticles } from './core/particle.js';

/** @type {Object} Current game state (immutable pattern) */
let gameState = createInitialState();

/** @type {Object|null} Renderer instance */
let renderer = null;

/** @type {Object|null} Input manager instance */
let input = null;

/** @type {Object|null} UI manager instance */
let ui = null;

/** @type {number} Timestamp of last frame */
let lastFrameTime = 0;

/** @type {number} Pulse animation timer */
let pulseTime = 0;

/** @type {number} Hovered mode button index (-1, 0, or 1) */
let hoveredBtn = -1;

/** @type {number|null} AI think timer ID */
let aiTimer = null;

/**
 * Initialize the game and start the loop.
 */
function init() {
  const canvas = document.getElementById('gameCanvas');
  if (!canvas) return;

  renderer = createRenderer(canvas);
  ui = createUIManager();

  input = createInputManager(canvas, {
    onCellClick: handleCellClick,
    onCellHover: handleCellHover,
    onRestart: handleRestart,
    onUndo: handleUndo,
    onBack: handleBack,
    onModeSelect: handleModeSelectClick,
    onClearScore: handleClearScore,
  });

  ui.update(gameState);
  lastFrameTime = performance.now();
  requestAnimationFrame(gameLoop);
}

/**
 * Handle a cell click event.
 * @param {number} cellIndex - The clicked cell index.
 */
function handleCellClick(cellIndex) {
  if (gameState.state === GAME_STATE.PLAYING) {
    gameState = processMove(gameState, cellIndex);
    ui.update(gameState);

    if (gameState.state === GAME_STATE.AI_THINKING && gameState.aiPending) {
      // Schedule AI move with delay
      aiTimer = setTimeout(() => {
        gameState = processAIMove(gameState);
        ui.update(gameState);
        aiTimer = null;
      }, AI_THINK_DELAY);
    }
  } else if (gameState.state === GAME_STATE.GAME_OVER) {
    // Click to restart
    handleRestart();
  }
}

/**
 * Handle mouse hover over cells.
 * @param {number} cellIndex - The hovered cell index or -1.
 * @param {number} mx - Mouse X position on canvas.
 * @param {number} my - Mouse Y position on canvas.
 */
function handleCellHover(cellIndex, mx, my) {
  if (renderer) {
    renderer.setHoveredCell(cellIndex);
    // Track hovered mode button during mode select
    if (gameState.state === GAME_STATE.MODE_SELECT) {
      hoveredBtn = renderer.getModeButtonAt(mx, my);
    }
  }
}

/**
 * Handle mode selection button click.
 * @param {number} mx - Mouse X position.
 * @param {number} my - Mouse Y position.
 */
function handleModeSelectClick(mx, my) {
  if (gameState.state !== GAME_STATE.MODE_SELECT || !renderer) return;
  const btnIdx = renderer.getModeButtonAt(mx, my);
  if (btnIdx === 0) {
    gameState = startGame(gameState, GAME_MODE.PVP);
    ui.update(gameState);
  } else if (btnIdx === 1) {
    gameState = startGame(gameState, GAME_MODE.AI);
    ui.update(gameState);
  }
}

/**
 * Handle restart action.
 */
function handleRestart() {
  if (aiTimer) {
    clearTimeout(aiTimer);
    aiTimer = null;
  }
  const mode = gameState.mode;
  if (mode) {
    gameState = startGame(gameState, mode);
    ui.update(gameState);
  }
}

/**
 * Handle undo action.
 */
function handleUndo() {
  if (gameState.state === GAME_STATE.PLAYING) {
    gameState = processUndo(gameState);
    ui.update(gameState);
  }
}

/**
 * Handle back to menu action.
 */
function handleBack() {
  if (aiTimer) {
    clearTimeout(aiTimer);
    aiTimer = null;
  }
  gameState = goToModeSelect(gameState);
  ui.update(gameState);
}

/**
 * Handle clear score action.
 */
function handleClearScore() {
  gameState = clearScores(gameState);
  ui.update(gameState);
}

/**
 * Main game loop.
 * @param {number} now - Current timestamp from requestAnimationFrame.
 */
function gameLoop(now) {
  const deltaTime = now - lastFrameTime;
  lastFrameTime = now;
  pulseTime += deltaTime / 1000;

  // Update win line animation
  if (gameState.winLine && gameState.winLineAnimProgress < 1) {
    const progress = Math.min(gameState.winLineAnimProgress + deltaTime / WIN_LINE_ANIM_DURATION, 1);
    gameState = updateWinLineProgress(gameState, progress);
  }

  // Update particles
  if (gameState.particles.length > 0) {
    const updatedParticles = removeDeadParticles(updateParticles(gameState.particles, deltaTime));
    gameState = updateParticlesState(gameState, updatedParticles);
  }

  // Render
  if (renderer) {
    renderer.render(gameState, now, pulseTime, hoveredBtn);
  }

  requestAnimationFrame(gameLoop);
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

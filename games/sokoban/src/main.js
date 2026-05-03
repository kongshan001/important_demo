/**
 * @fileoverview Sokoban main entry point.
 * Initializes all subsystems and runs the requestAnimationFrame game loop.
 */

import { RENDER, ANIM, GAME_STATE, ACTION, LEVEL_SELECT_LAYOUT } from './config.js';
import { LEVELS } from './core/levels.js';
import { createGame } from './core/game.js';
import { createRenderer } from './renderer.js';
import { createInputManager } from './input.js';
import { createUI } from './ui.js';

/** @type {HTMLCanvasElement|null} */
let canvas = null;
let renderer = null;
let game = null;
let input = null;
let ui = null;

// Animation state for smooth movement
let animState = {
  moveProgress: 1,
  movingPlayer: null,
  movingBox: null,
};

// Previous snapshot for tracking box-on-target events
let prevBoxOnTarget = null;

/**
 * Initialize the game.
 */
function init() {
  canvas = document.getElementById('game-canvas');
  if (!canvas) {
    console.error('Canvas element not found');
    return;
  }

  renderer = createRenderer(canvas);
  game = createGame();
  input = createInputManager();
  ui = createUI();

  ui.init();
  input.init();

  // Start at level select
  game.getStateMachine().onStateChange((_oldState, newState) => {
    if (newState === GAME_STATE.PLAYING) {
      const snapshot = game.getSnapshot();
      if (snapshot) {
        const gs = snapshot.gameState;
        renderer.resize(gs.width, gs.height);
        prevBoxOnTarget = null;
      }
    }
  });

  // Show level select screen
  renderer.resize(400, 400);
  requestAnimationFrame(gameLoop);
}

let lastTime = 0;

// Track raw key events for level select (digits and Enter)
let rawKeyQueue = [];

/**
 * Main game loop driven by requestAnimationFrame.
 * @param {number} timestamp - Current timestamp from rAF.
 */
function gameLoop(timestamp) {
  const dt = lastTime ? timestamp - lastTime : 16;
  lastTime = timestamp;

  // Cap dt to avoid large jumps
  const cappedDt = Math.min(dt, 100);

  // Process input
  const actions = input.consumeActions();
  const stateName = game.getStateMachine().getState();

  if (stateName === GAME_STATE.LEVEL_SELECT) {
    processLevelSelectActions(actions);
  } else if (stateName === GAME_STATE.LEVEL_COMPLETE) {
    processLevelCompleteActions(actions);
  } else {
    for (const action of actions) {
      game.processAction(action);
    }
  }

  // Update game logic
  game.update(cappedDt);

  // Update animation progress
  if (animState.moveProgress < 1) {
    animState.moveProgress += cappedDt / ANIM.MOVE_DURATION;
    if (animState.moveProgress > 1) animState.moveProgress = 1;
  }

  // Render based on state
  const snapshot = game.getSnapshot();
  const particles = game.getParticleSystem().getParticles();

  if (stateName === GAME_STATE.LEVEL_SELECT) {
    renderer.drawLevelSelect(game.getLevels());
  } else if (stateName === GAME_STATE.PLAYING || stateName === GAME_STATE.PAUSED) {
    // Check for box-on-target events using the new consume API
    const boxOnTarget = game.consumeBoxOnTarget();
    if (boxOnTarget) {
      const gs = snapshot.gameState;
      const cellSize = RENDER.CELL_SIZE;
      const pad = RENDER.CANVAS_PADDING;
      const px = pad + boxOnTarget.x * cellSize + cellSize / 2;
      const py = pad + boxOnTarget.y * cellSize + cellSize / 2;
      game.getParticleSystem().boxOnTargetEffect(px, py);
    }

    renderer.draw(snapshot, animState, particles, cappedDt);

    if (stateName === GAME_STATE.PAUSED) {
      renderer.drawPauseOverlay();
    }

    // Reset animation after rendering
    if (animState.moveProgress >= 1) {
      animState.movingPlayer = null;
      animState.movingBox = null;
    }
  } else if (stateName === GAME_STATE.LEVEL_COMPLETE) {
    // Check for level-complete event using the new consume API
    const levelComplete = game.consumeLevelComplete();
    if (levelComplete) {
      const size = renderer.getCanvasSize();
      game.getParticleSystem().levelCompleteEffect(size.width, size.height);
    }

    renderer.draw(snapshot, animState, particles, cappedDt);
    renderer.drawLevelCompleteOverlay(snapshot.gameState.moves, snapshot.bestScore);
  }

  // Update UI panel
  ui.update(snapshot);

  requestAnimationFrame(gameLoop);
}

/**
 * Process actions during level select screen.
 * Handles number keys for level selection.
 * @param {string[]} actions
 */
function processLevelSelectActions(actions) {
  for (const action of actions) {
    if (action === ACTION.SELECT_LEVEL || action === ACTION.PAUSE) {
      // ESC pressed -- already on level select, do nothing
      return;
    }
  }
}

/**
 * Process raw keydown events for level select.
 * Handles digit keys 1-9 for level selection.
 * @param {string} key - The raw key string from the keyboard event.
 */
function handleLevelSelectKey(key) {
  // Digit keys for level selection
  if (key >= '1' && key <= '9') {
    const levelIndex = parseInt(key, 10) - 1; // 1-indexed display -> 0-indexed
    const levels = game.getLevels();
    if (levelIndex < levels.length && levels[levelIndex].unlocked) {
      if (!renderer.isFading()) {
        renderer.startFadeOut(() => {
          game.selectLevel(levelIndex);
          renderer.startFadeIn();
        });
      }
    }
    return;
  }
}

/**
 * Process actions during level complete screen.
 * ESC returns to level select, ENTER advances to next level.
 * @param {string[]} actions
 */
function processLevelCompleteActions(actions) {
  for (const action of actions) {
    if (action === ACTION.SELECT_LEVEL) {
      if (!renderer.isFading()) {
        renderer.startFadeOut(() => {
          game.getStateMachine().transition(GAME_STATE.LEVEL_SELECT);
          renderer.startFadeIn();
        });
      }
      return;
    }
  }
}

/**
 * Process raw keydown events for level complete screen.
 * ENTER advances to the next level.
 * @param {string} key - The raw key string from the keyboard event.
 */
function handleLevelCompleteKey(key) {
  if (key === 'Enter') {
    const nextIndex = game.getCurrentLevelIndex() + 1;
    const levels = game.getLevels();
    if (nextIndex < levels.length && levels[nextIndex].unlocked) {
      if (!renderer.isFading()) {
        renderer.startFadeOut(() => {
          game.startLevel(nextIndex);
          renderer.startFadeIn();
        });
      }
    } else {
      // No more levels -- go back to level select
      if (!renderer.isFading()) {
        renderer.startFadeOut(() => {
          game.getStateMachine().transition(GAME_STATE.LEVEL_SELECT);
          renderer.startFadeIn();
        });
      }
    }
    return;
  }
}

/**
 * Set up canvas click handler for level select.
 */
function setupCanvasClick() {
  if (!canvas) return;
  canvas.addEventListener('click', (e) => {
    if (!game || game.getStateMachine().getState() !== GAME_STATE.LEVEL_SELECT) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const levels = game.getLevels();
    const layout = LEVEL_SELECT_LAYOUT;
    const cols = layout.COLS;
    const btnSize = layout.BTN_SIZE;
    const gap = layout.GAP;
    const startX = (canvas.width - cols * (btnSize + gap) + gap) / 2;
    const startY = layout.START_Y;

    for (let i = 0; i < levels.length; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const bx = startX + col * (btnSize + gap);
      const by = startY + row * (btnSize + gap);

      if (x >= bx && x <= bx + btnSize && y >= by && y <= by + btnSize) {
        if (levels[i].unlocked) {
          if (!renderer.isFading()) {
            renderer.startFadeOut(() => {
              game.selectLevel(i);
              renderer.startFadeIn();
            });
          }
        }
        return;
      }
    }
  });
}

/**
 * Set up global keydown handler for raw key events
 * (digit keys for level select, Enter for level complete).
 */
function setupRawKeyHandler() {
  if (typeof window === 'undefined') return;

  window.addEventListener('keydown', (e) => {
    const stateName = game.getStateMachine().getState();

    if (stateName === GAME_STATE.LEVEL_SELECT) {
      // Only handle digit keys here; action keys are handled by input manager
      if (e.key >= '1' && e.key <= '9') {
        e.preventDefault();
        handleLevelSelectKey(e.key);
      }
    } else if (stateName === GAME_STATE.LEVEL_COMPLETE) {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleLevelCompleteKey(e.key);
      }
    }
  });
}

// Initialize when DOM is ready
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      init();
      setupCanvasClick();
      setupRawKeyHandler();
    });
  } else {
    init();
    setupCanvasClick();
    setupRawKeyHandler();
  }
}

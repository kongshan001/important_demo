/**
 * @fileoverview Main entry point for Space Invaders.
 * Initializes all systems and runs the game loop via requestAnimationFrame.
 */

import { CANVAS_WIDTH, CANVAS_HEIGHT } from './config.js';
import { createStateMachine } from './state.js';
import { createGame } from './core/game.js';
import { createInputManager, Actions } from './input.js';
import { createRenderer } from './renderer.js';
import { createUI } from './ui.js';

/**
 * Initialize and start the Space Invaders game.
 */
function init() {
  const canvas = document.getElementById('game-canvas');

  if (!canvas) {
    console.error('Required canvas element not found');
    return;
  }

  // Set canvas dimensions
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  // Create systems
  const stateMachine = createStateMachine();
  const game = createGame({ stateMachine });
  const renderer = createRenderer(canvas);
  const ui = createUI();
  const input = createInputManager();

  ui.init();

  // Last timestamp for delta time
  let lastTime = 0;

  /**
   * Main game loop driven by requestAnimationFrame.
   * @param {number} timestamp - Current timestamp from rAF
   */
  function gameLoop(timestamp) {
    const dt = lastTime ? (timestamp - lastTime) : 0;
    lastTime = timestamp;

    // Clamp dt to prevent huge jumps (e.g., after tab switch)
    const clampedDt = Math.min(dt, 100);

    // Process discrete input actions
    const actions = input.consumeActions();
    for (const action of actions) {
      switch (action) {
        case Actions.START:
          game.processAction('START');
          break;
        case Actions.PAUSE:
          game.processAction('PAUSE');
          break;
        case Actions.SHOOT:
          if (stateMachine.isPlaying()) {
            game.handleShoot();
          }
          break;
      }
    }

    // Continuous movement via held keys
    if (stateMachine.isPlaying()) {
      if (input.isDown(Actions.MOVE_LEFT)) {
        game.handleMove(-1, clampedDt);
      }
      if (input.isDown(Actions.MOVE_RIGHT)) {
        game.handleMove(1, clampedDt);
      }
    }

    // Update game logic
    game.update(clampedDt);

    // Render
    const snapshot = game.getSnapshot();
    renderer.render(snapshot, game.particleSystem.getParticles());
    ui.update(snapshot);

    requestAnimationFrame(gameLoop);
  }

  // Initial render
  const initialSnapshot = game.getSnapshot();
  renderer.render(initialSnapshot);
  ui.update(initialSnapshot);

  // Start the loop
  requestAnimationFrame(gameLoop);

  // Touch controls setup
  setupTouchControls(input);
}

/**
 * Setup touch controls for mobile.
 * @param {object} input - Input manager
 */
function setupTouchControls(input) {
  const btnLeft = document.getElementById('btn-left');
  const btnRight = document.getElementById('btn-right');
  const btnShoot = document.getElementById('btn-shoot');

  if (btnLeft) {
    btnLeft.addEventListener('touchstart', (e) => {
      e.preventDefault();
      input.holdKey('ArrowLeft');
    });
    btnLeft.addEventListener('touchend', (e) => {
      e.preventDefault();
      input.releaseKey('ArrowLeft');
    });
  }
  if (btnRight) {
    btnRight.addEventListener('touchstart', (e) => {
      e.preventDefault();
      input.holdKey('ArrowRight');
    });
    btnRight.addEventListener('touchend', (e) => {
      e.preventDefault();
      input.releaseKey('ArrowRight');
    });
  }
  if (btnShoot) {
    btnShoot.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (typeof document !== 'undefined') {
        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
      }
    });
  }
}

// Initialize when DOM is ready
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}

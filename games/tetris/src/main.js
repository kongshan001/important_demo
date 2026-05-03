/**
 * @fileoverview Main entry point for the Tetris game.
 * Initializes all systems and runs the game loop.
 */

import { CANVAS_WIDTH, CANVAS_HEIGHT, PREVIEW_CANVAS_SIZE, GameState } from './config.js';
import { createStateMachine } from './state.js';
import { createGame } from './core/game.js';
import { createInputManager, Actions } from './input.js';
import { createRenderer } from './renderer.js';
import { createUI } from './ui.js';
import { createParticleSystem } from './core/particle.js';

/**
 * Initialize and start the Tetris game.
 * Called on DOMContentLoaded.
 */
function init() {
  // Get canvas elements
  const gameCanvas = document.getElementById('game-canvas');
  const nextCanvas = document.getElementById('next-canvas');

  if (!gameCanvas || !nextCanvas) {
    console.error('Required canvas elements not found');
    return;
  }

  // Set canvas dimensions
  gameCanvas.width = CANVAS_WIDTH;
  gameCanvas.height = CANVAS_HEIGHT;
  nextCanvas.width = PREVIEW_CANVAS_SIZE;
  nextCanvas.height = PREVIEW_CANVAS_SIZE;

  // Create systems
  const stateMachine = createStateMachine();
  const particleSystem = createParticleSystem();
  const game = createGame({ stateMachine, particleSystem });
  const renderer = createRenderer(gameCanvas);
  const ui = createUI(nextCanvas);
  const input = createInputManager();

  // Last timestamp for delta time calculation
  let lastTime = 0;

  /**
   * The main game loop, driven by requestAnimationFrame.
   * @param {number} timestamp - Current timestamp from rAF
   */
  function gameLoop(timestamp) {
    const dt = lastTime ? (timestamp - lastTime) : 0;
    lastTime = timestamp;

    // Process input
    const actions = input.consumeActions(dt);
    for (const action of actions) {
      switch (action) {
        case Actions.START:
          if (stateMachine.isWaiting() || stateMachine.isGameOver()) {
            game.start();
          }
          break;
        case Actions.PAUSE:
          game.togglePause();
          break;
        default:
          // Only process game actions when playing
          if (stateMachine.isPlaying()) {
            switch (action) {
              case Actions.MOVE_LEFT:
                game.movePiece(-1);
                break;
              case Actions.MOVE_RIGHT:
                game.movePiece(1);
                break;
              case Actions.ROTATE_CW:
                game.rotatePiece(1);
                break;
              case Actions.ROTATE_CCW:
                game.rotatePiece(-1);
                break;
              case Actions.SOFT_DROP:
                game.softDrop();
                break;
              case Actions.HARD_DROP:
                game.hardDrop();
                break;
            }
          }
          break;
      }
    }

    // Also handle held soft drop
    if (stateMachine.isPlaying() && input.isDown(Actions.SOFT_DROP)) {
      // Soft drop is handled by actions already, but we could add auto-repeat here
    }

    // Update game logic
    game.update(dt);

    // Update particles
    particleSystem.update(dt / 1000);

    // Render
    const snapshot = game.getSnapshot();
    renderer.render(snapshot, particleSystem.particles());
    ui.update(snapshot);

    requestAnimationFrame(gameLoop);
  }

  // Initial render (waiting screen)
  const initialSnapshot = game.getSnapshot();
  renderer.render(initialSnapshot);
  ui.update(initialSnapshot);

  // Start the loop
  requestAnimationFrame(gameLoop);
}

// Initialize when DOM is ready
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}

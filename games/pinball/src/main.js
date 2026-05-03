/**
 * @fileoverview Main entry point for Pinball.
 * Initializes all systems and runs the game loop via requestAnimationFrame.
 */

import { CANVAS_WIDTH, CANVAS_HEIGHT, GameState } from './config.js';
import { createStateMachine } from './state.js';
import { createGame } from './core/game.js';
import { createInputManager, Actions } from './input.js';
import { createRenderer } from './renderer.js';
import { createUI } from './ui.js';

/**
 * Initialize and start the Pinball game.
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

  // Track plunger state
  let plungerWasDown = false;

  /**
   * Main game loop driven by requestAnimationFrame.
   * @param {number} timestamp - Current timestamp from rAF
   */
  function gameLoop(timestamp) {
    const dt = lastTime ? (timestamp - lastTime) : 0;
    lastTime = timestamp;

    // Clamp dt to prevent huge jumps
    const clampedDt = Math.min(dt, 100);

    // Process discrete input actions
    const actions = input.consumeActions();
    for (const action of actions) {
      switch (action) {
        case Actions.START:
          if (stateMachine.isReady()) {
            game.processAction('START');
          } else if (stateMachine.isGameOver()) {
            game.processAction('RESTART');
          }
          break;
        case Actions.PAUSE:
          game.processAction('PAUSE');
          break;
      }
    }

    // Continuous input: flippers and plunger
    if (stateMachine.isPlaying()) {
      // Left flipper
      if (input.isDown(Actions.LEFT_FLIPPER)) {
        game.leftFlipper.activate();
      } else {
        game.leftFlipper.deactivate();
      }

      // Right flipper
      if (input.isDown(Actions.RIGHT_FLIPPER)) {
        game.rightFlipper.activate();
      } else {
        game.rightFlipper.deactivate();
      }

      // Plunger
      const plungerDown = input.isDown(Actions.PLUNGER);
      if (plungerDown && !plungerWasDown) {
        game.handlePlungerCharge();
      } else if (!plungerDown && plungerWasDown) {
        game.handlePlungerRelease();
      }
      plungerWasDown = plungerDown;
    }

    // Update game logic
    game.update(clampedDt);

    // Render
    const snapshot = game.getSnapshot();
    renderer.render(snapshot);
    ui.update(snapshot);

    requestAnimationFrame(gameLoop);
  }

  // Initial render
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

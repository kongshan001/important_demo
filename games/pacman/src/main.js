/**
 * @fileoverview Main entry point for Pac-Man.
 * Initializes all subsystems and runs the requestAnimationFrame game loop.
 */

import { LOOP } from './config.js';
import { createGame } from './core/game.js';
import { createStateMachine } from './state.js';
import { createRenderer } from './renderer.js';
import { createInputManager } from './input.js';
import { createUI } from './ui.js';

// --- Initialize subsystems ---

const canvas = document.getElementById('game-canvas');
const game = createGame();
const stateMachine = createStateMachine();
const renderer = createRenderer(canvas);
const input = createInputManager();
const ui = createUI();

game.setStateMachine(stateMachine);
input.init();
ui.init();

// Bind touch controls
input.bindTouch(canvas);

// --- Game initialization ---

game.start(1);
const size = game.getPixelSize();
renderer.resize(size.width, size.height);

// --- Game loop ---

let lastTime = 0;

/**
 * Main game loop driven by requestAnimationFrame.
 * @param {number} timestamp - Current timestamp from rAF.
 */
function gameLoop(timestamp) {
  if (lastTime === 0) {
    lastTime = timestamp;
  }

  let dt = timestamp - lastTime;
  lastTime = timestamp;

  // Clamp delta to prevent spiral of death
  if (dt > LOOP.MAX_DT) {
    dt = LOOP.MAX_DT;
  }

  // Process input
  const actions = input.consumeActions();
  for (const action of actions) {
    game.processAction(action);
  }

  // Update game state
  game.update(dt);

  // Render
  const snapshot = game.getSnapshot();
  renderer.draw(snapshot, dt);

  // Update UI panel
  ui.update(snapshot);

  requestAnimationFrame(gameLoop);
}

// Start the loop
requestAnimationFrame(gameLoop);

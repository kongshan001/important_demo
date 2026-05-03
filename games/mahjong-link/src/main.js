import { GAME_STATE, ACTION, LEVELS, RENDER } from './config.js';
import { createGame } from './core/game.js';
import { createRenderer } from './renderer.js';
import { createInputManager } from './input.js';
import { createUI } from './ui.js';

const canvas = document.getElementById('game-canvas');
const renderer = createRenderer(canvas);
const game = createGame();
const input = createInputManager();
const ui = createUI();

// Initialize subsystems
ui.init();
ui.bindButtons(game);
input.init();

// Initial canvas size for READY state (use level 1 dimensions)
const firstLevel = LEVELS[0];
renderer.resize(firstLevel.cols, firstLevel.rows);

// Track current grid dimensions for canvas resizing
let currentRows = firstLevel.rows;
let currentCols = firstLevel.cols;

// Flag for canvas click-to-start on overlays
canvas.addEventListener('click', () => {
  const state = game.getGameState();
  if (state === GAME_STATE.READY || state === GAME_STATE.GAME_OVER || state === GAME_STATE.LEVEL_COMPLETE) {
    game.processAction(ACTION.START);
  }
});

let lastTime = 0;

function gameLoop(timestamp) {
  const dt = lastTime === 0 ? 16 : Math.min(timestamp - lastTime, 100);
  lastTime = timestamp;

  // Process input actions
  const actions = input.consumeActions();
  for (const action of actions) {
    if (typeof action === 'string') {
      game.processAction(action);
    } else if (action && action.type === ACTION.SELECT_TILE) {
      game.handleClick(action.row, action.col);
    }
  }

  // Update game logic
  game.update(dt);

  // Get state for rendering
  const snapshot = game.getGameSnapshot();
  const fsmState = game.getGameState();

  // Resize canvas if grid dimensions changed
  if (snapshot && (snapshot.rows !== currentRows || snapshot.cols !== currentCols)) {
    currentRows = snapshot.rows;
    currentCols = snapshot.cols;
    renderer.resize(currentCols, currentRows);
    // Update input grid config
    input.bindCanvas(canvas, { rows: currentRows, cols: currentCols });
  }

  // If no canvas binding yet, bind now
  if (snapshot && !input._canvasBound) {
    input.bindCanvas(canvas, { rows: snapshot.rows, cols: snapshot.cols });
    input._canvasBound = true;
  }

  // Render
  renderer.draw(snapshot, fsmState, game.getParticleSystem(), dt);

  // Update UI
  ui.update(snapshot, fsmState);

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);

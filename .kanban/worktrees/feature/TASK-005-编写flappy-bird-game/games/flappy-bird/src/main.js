/**
 * Main Entry Point
 * Initializes the game on DOMContentLoaded.
 * Creates Canvas, InputManager, and Game instances.
 */
import { CANVAS_WIDTH, CANVAS_HEIGHT } from './config.js';
import { InputManager } from './input.js';
import { Game } from './core/game.js';

document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('gameCanvas');
  if (!canvas) {
    console.error('Canvas element #gameCanvas not found');
    return;
  }

  // Ensure canvas dimensions match config
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  const inputManager = new InputManager(canvas);
  const game = new Game(canvas, inputManager);

  game.start();
});

/**
 * main.js - Entry point
 *
 * Waits for DOMContentLoaded, creates the Game instance, and starts
 * the game loop.
 */

import { Game } from './core/game.js';

document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  const overlay = document.getElementById('overlay');

  if (!canvas || !overlay) {
    console.error('Breakout: Missing #game-canvas or #overlay element.');
    return;
  }

  const game = new Game(canvas, overlay);
  game.start();
});

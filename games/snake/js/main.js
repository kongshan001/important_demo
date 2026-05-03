/**
 * Snake Game - Main Entry Module
 *
 * Assembles all sub-modules and manages the game loop.
 * This is the only file that touches the DOM directly.
 *
 * @module main
 */

'use strict';

import {
  COLS, ROWS, CANVAS_WIDTH, CANVAS_HEIGHT,
  BASE_INTERVAL, SPEED_DECREMENT, MIN_INTERVAL,
  FOOD_PER_LEVEL, INITIAL_SNAKE_LENGTH, POINTS_PER_FOOD,
  GameState,
} from './config.js';

import { createSnake, moveSnake, queueDirection } from './snake.js';
import { spawnFood } from './food.js';
import { createGameState, handleSpaceAction } from './state.js';
import { createRenderer } from './renderer.js';
import { initKeyboardInput, initTouchInput, initOverlayInput } from './input.js';

/* ============================================
   DOM REFERENCES
   ============================================ */

const canvas = document.getElementById('game-canvas');
const overlayEl = document.getElementById('overlay');
const overlayTitleEl = document.getElementById('overlay-title');
const overlayMessageEl = document.getElementById('overlay-message');
const overlaySubMessageEl = document.getElementById('overlay-sub-message');
const scoreEl = document.getElementById('score');
const levelEl = document.getElementById('level');
const highScoreEl = document.getElementById('high-score');

/* ============================================
   GAME STATE
   ============================================ */

const renderer = createRenderer(canvas);

let gameState = createGameState();
let snake = [];
let currentDirection = 'RIGHT';
let nextDirection = 'RIGHT';
let food = { x: 0, y: 0 };
let accumulator = 0;
let rafId = null;
let lastTime = 0;

/* ============================================
   INITIALIZATION
   ============================================ */

function initCanvas() {
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
}

function loadHighScore() {
  try {
    const stored = localStorage.getItem('snake_high_score');
    if (stored !== null) {
      gameState.highScore = parseInt(stored, 10) || 0;
    }
  } catch (_e) {
    // localStorage may be blocked
  }
  highScoreEl.textContent = gameState.highScore;
}

function saveHighScore() {
  try {
    localStorage.setItem('snake_high_score', String(gameState.highScore));
  } catch (_e) {
    // Silently ignore storage errors
  }
}

function resetGame() {
  snake = createSnake(COLS, ROWS, INITIAL_SNAKE_LENGTH);
  currentDirection = 'RIGHT';
  nextDirection = 'RIGHT';
  gameState.score = 0;
  gameState.level = 1;
  gameState.foodEaten = 0;
  gameState.moveInterval = BASE_INTERVAL;
  accumulator = 0;
  lastTime = 0;

  scoreEl.textContent = '0';
  levelEl.textContent = '1';

  food = spawnFood(snake, COLS, ROWS);
}

/* ============================================
   OVERLAY / UI
   ============================================ */

function updateOverlay() {
  switch (gameState.state) {
    case GameState.WAITING:
      overlayEl.classList.remove('hidden');
      overlayTitleEl.textContent = 'SNAKE';
      overlayMessageEl.textContent = 'Press SPACE to Start';
      overlaySubMessageEl.textContent = '';
      break;

    case GameState.PLAYING:
      overlayEl.classList.add('hidden');
      break;

    case GameState.PAUSED:
      overlayEl.classList.remove('hidden');
      overlayTitleEl.textContent = 'PAUSED';
      overlayMessageEl.textContent = 'Press SPACE to Resume';
      overlaySubMessageEl.textContent = '';
      break;

    case GameState.GAME_OVER:
      overlayEl.classList.remove('hidden');
      overlayTitleEl.textContent = 'GAME OVER';
      overlayMessageEl.textContent = 'Score: ' + gameState.score;
      overlaySubMessageEl.textContent = 'Press SPACE to Restart';
      break;
  }
}

/* ============================================
   INPUT HANDLERS
   ============================================ */

function onDirection(dirName) {
  if (gameState.state !== GameState.PLAYING) return;
  nextDirection = queueDirection(currentDirection, nextDirection, dirName);
}

function onSpace() {
  const prevState = gameState.state;
  gameState.state = handleSpaceAction(gameState.state);

  if (prevState === GameState.GAME_OVER && gameState.state === GameState.PLAYING) {
    resetGame();
  }

  updateOverlay();
}

/* ============================================
   GAME MECHANICS
   ============================================ */

function eatFood() {
  gameState.score += POINTS_PER_FOOD;
  gameState.foodEaten++;
  scoreEl.textContent = gameState.score;

  if (gameState.foodEaten >= FOOD_PER_LEVEL) {
    gameState.foodEaten = 0;
    gameState.level++;
    levelEl.textContent = gameState.level;
    gameState.moveInterval = Math.max(MIN_INTERVAL, BASE_INTERVAL - (gameState.level - 1) * SPEED_DECREMENT);
  }

  food = spawnFood(snake, COLS, ROWS);
  if (food === null) {
    // Player filled the entire board -- treat as game over
    doGameOver();
  }
}

function doGameOver() {
  if (gameState.score > gameState.highScore) {
    gameState.highScore = gameState.score;
    highScoreEl.textContent = gameState.highScore;
    saveHighScore();
  }
  gameState.state = GameState.GAME_OVER;
  updateOverlay();
}

function tick() {
  currentDirection = nextDirection;
  const result = moveSnake(snake, currentDirection, food, COLS, ROWS);

  if (result.collision) {
    doGameOver();
    return;
  }

  snake = result.snake;

  if (result.ateFood) {
    eatFood();
  }
}

/* ============================================
   GAME LOOP
   ============================================ */

function gameLoop(timestamp) {
  rafId = requestAnimationFrame(gameLoop);

  if (lastTime === 0) {
    lastTime = timestamp;
  }

  const delta = timestamp - lastTime;
  lastTime = timestamp;

  if (gameState.state === GameState.PLAYING) {
    accumulator += delta;

    while (accumulator >= gameState.moveInterval) {
      accumulator -= gameState.moveInterval;
      tick();

      if (gameState.state !== GameState.PLAYING) {
        break;
      }
    }
  }

  renderer.render(snake, currentDirection, food);
}

/* ============================================
   RESPONSIVE CANVAS SCALING
   ============================================ */

function resizeCanvas() {
  const gameArea = document.getElementById('game-area');
  if (!gameArea) return;

  const containerWidth = gameArea.parentElement.clientWidth - 24; // padding
  const scale = Math.min(1, containerWidth / CANVAS_WIDTH);
  gameArea.style.transform = 'scale(' + scale + ')';
  gameArea.style.transformOrigin = 'top center';
}

/* ============================================
   BOOTSTRAP
   ============================================ */

function main() {
  initCanvas();
  loadHighScore();
  resetGame();
  gameState.state = GameState.WAITING;
  updateOverlay();

  // Set up input
  initKeyboardInput({ onDirection, onSpace });
  initTouchInput({ onDirection });
  initOverlayInput({ onSpace });

  // Responsive scaling
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // Start render loop
  rafId = requestAnimationFrame(gameLoop);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', main);
} else {
  main();
}

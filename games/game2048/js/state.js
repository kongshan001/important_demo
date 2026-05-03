'use strict';

/**
 * Game state management module for 2048.
 * Manages the game lifecycle, scoring, undo history, and win/loss detection.
 * @module state
 */

import {
  GRID_SIZE,
  SPAWN_PROBABILITY_2,
  WIN_VALUE,
  STORAGE_KEY_BEST,
  GameState,
} from './config.js';
import {
  createEmptyGrid,
  getAvailableCells,
  spawnTile,
  moveGrid,
  canMove,
  hasValue,
  cloneGrid,
} from './grid.js';

/**
 * Create the initial game state object.
 * @returns {{ status: string, score: number, bestScore: number, grid: Array, previousState: Object|null, wonNotified: boolean }}
 */
export function createGameState() {
  return {
    status: GameState.IDLE,
    score: 0,
    bestScore: loadBestScore(),
    grid: createEmptyGrid(),
    previousState: null,
    wonNotified: false,
  };
}

/**
 * Pick a random empty cell from the grid.
 * @param {Array<Array<*>>} grid - The game grid.
 * @returns {{row:number,col:number}|null} A random empty cell, or null if full.
 */
function getRandomEmptyCell(grid) {
  const available = getAvailableCells(grid);
  if (available.length === 0) return null;
  return available[Math.floor(Math.random() * available.length)];
}

/**
 * Spawn a random tile (90% value 2, 10% value 4) in an empty cell.
 * @param {Array<Array<*>>} grid - The game grid (mutated).
 * @returns {{id:number,value:number,row:number,col:number}|null} The spawned tile, or null if no room.
 */
export function spawnRandomTile(grid) {
  const cell = getRandomEmptyCell(grid);
  if (cell === null) return null;
  const value = Math.random() < SPAWN_PROBABILITY_2 ? 2 : 4;
  return spawnTile(grid, value, cell.row, cell.col);
}

/**
 * Start a new game: reset grid, place two initial tiles, set state to PLAYING.
 * @param {Object} gameState - The game state object (mutated).
 */
export function startGame(gameState) {
  gameState.grid = createEmptyGrid();
  gameState.score = 0;
  gameState.previousState = null;
  gameState.wonNotified = false;
  gameState.status = GameState.PLAYING;

  // Spawn two initial tiles
  spawnRandomTile(gameState.grid);
  spawnRandomTile(gameState.grid);
}

/**
 * Perform a move in the given direction.
 * Updates score, spawns new tile, checks win/loss conditions.
 * @param {Object} gameState - The game state object (mutated).
 * @param {string} direction - One of Direction.UP/DOWN/LEFT/RIGHT.
 * @returns {{ moved: boolean, scoreGained: number, won: boolean, gameOver: boolean, mergedIds: Set<number> }}
 */
export function performMove(gameState, direction) {
  if (gameState.status !== GameState.PLAYING) {
    return { moved: false, scoreGained: 0, won: false, gameOver: false, mergedIds: new Set() };
  }

  const result = moveGrid(gameState.grid, direction);

  if (!result.moved) {
    return { moved: false, scoreGained: 0, won: false, gameOver: false, mergedIds: new Set() };
  }

  // Collect merged tile IDs from the new grid before spawning
  const mergedIds = new Set();
  for (const pos of result.mergedPositions) {
    const tile = result.grid[pos.row][pos.col];
    if (tile !== null) {
      mergedIds.add(tile.id);
    }
  }

  // Save undo snapshot (before this move's changes)
  gameState.previousState = {
    grid: gameState.grid,
    score: gameState.score,
  };

  gameState.grid = result.grid;
  gameState.score += result.score;

  // Update best score
  if (gameState.score > gameState.bestScore) {
    gameState.bestScore = gameState.score;
    saveBestScore(gameState.bestScore);
  }

  // Spawn new tile
  spawnRandomTile(gameState.grid);

  // Check win
  let won = false;
  if (!gameState.wonNotified && hasValue(gameState.grid, WIN_VALUE)) {
    gameState.wonNotified = true;
    gameState.status = GameState.WON;
    won = true;
  }

  // Check game over
  let gameOver = false;
  if (!won && !canMove(gameState.grid)) {
    gameState.status = GameState.GAME_OVER;
    gameOver = true;
  }

  return {
    moved: true,
    scoreGained: result.score,
    won,
    gameOver,
    mergedIds,
  };
}

/**
 * Check if undo is available.
 * @param {Object} gameState - The game state object.
 * @returns {boolean} True if undo is possible.
 */
export function canUndo(gameState) {
  return gameState.previousState !== null && gameState.status === GameState.PLAYING;
}

/**
 * Undo the last move, restoring the previous grid and score.
 * @param {Object} gameState - The game state object (mutated).
 * @returns {boolean} True if undo was performed.
 */
export function undo(gameState) {
  if (!canUndo(gameState)) return false;

  gameState.grid = gameState.previousState.grid;
  gameState.score = gameState.previousState.score;
  gameState.previousState = null;

  return true;
}

/**
 * Check if the game is over (no moves possible).
 * @param {Array<Array<*>>} grid - The game grid.
 * @returns {boolean} True if no moves are possible.
 */
export function isGameOver(grid) {
  return !canMove(grid);
}

/**
 * Check if the win condition has been met.
 * @param {Array<Array<*>>} grid - The game grid.
 * @returns {boolean} True if a tile with value WIN_VALUE exists.
 */
export function hasWon(grid) {
  return hasValue(grid, WIN_VALUE);
}

/**
 * Save the best score to localStorage.
 * @param {number} score - The score to save.
 */
export function saveBestScore(score) {
  try {
    localStorage.setItem(STORAGE_KEY_BEST, String(score));
  } catch {
    // localStorage may be unavailable in some environments
  }
}

/**
 * Load the best score from localStorage.
 * @returns {number} The best score, or 0 if not found.
 */
export function loadBestScore() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY_BEST);
    return stored !== null ? parseInt(stored, 10) : 0;
  } catch {
    return 0;
  }
}

/**
 * Continue playing after winning (dismiss the win overlay).
 * @param {Object} gameState - The game state object (mutated).
 */
export function continueAfterWin(gameState) {
  if (gameState.status === GameState.WON) {
    gameState.status = GameState.PLAYING;
  }
}

/**
 * Pause the game.
 * @param {Object} gameState - The game state object (mutated).
 */
export function pauseGame(gameState) {
  if (gameState.status === GameState.PLAYING) {
    gameState.status = GameState.PAUSED;
  }
}

/**
 * Resume the game from pause.
 * @param {Object} gameState - The game state object (mutated).
 */
export function resumeGame(gameState) {
  if (gameState.status === GameState.PAUSED) {
    gameState.status = GameState.PLAYING;
  }
}

/**
 * Toggle pause state.
 * @param {Object} gameState - The game state object (mutated).
 */
export function togglePause(gameState) {
  if (gameState.status === GameState.PLAYING) {
    pauseGame(gameState);
  } else if (gameState.status === GameState.PAUSED) {
    resumeGame(gameState);
  }
}

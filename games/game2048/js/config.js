'use strict';

/**
 * Game configuration constants for 2048.
 * @module config
 */

/** Grid dimensions */
export const GRID_SIZE = 4;

/** CSS transition duration in milliseconds */
export const ANIMATION_DURATION = 150;

/** Probability that a newly spawned tile has value 2 (vs 4) */
export const SPAWN_PROBABILITY_2 = 0.9;

/** Tile value that triggers the win condition */
export const WIN_VALUE = 2048;

/** localStorage key for persisting the best score */
export const STORAGE_KEY_BEST = 'game2048_best_score';

/**
 * Game state machine enum.
 * @readonly
 * @enum {string}
 */
export const GameState = Object.freeze({
  IDLE: 'IDLE',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  WON: 'WON',
  GAME_OVER: 'GAME_OVER',
});

/**
 * Direction enum for tile movement.
 * @readonly
 * @enum {string}
 */
export const Direction = Object.freeze({
  UP: 'UP',
  DOWN: 'DOWN',
  LEFT: 'LEFT',
  RIGHT: 'RIGHT',
});

/**
 * Color and font-size mapping for each tile value.
 * Keys are tile values, values are objects with { bg, color, fontSize }.
 */
export const TILE_COLORS = Object.freeze({
  2:    { bg: '#eee4da', color: '#776e65', fontSize: '2rem' },
  4:    { bg: '#ede0c8', color: '#776e65', fontSize: '2rem' },
  8:    { bg: '#f2b179', color: '#f9f6f2', fontSize: '2rem' },
  16:   { bg: '#f59563', color: '#f9f6f2', fontSize: '1.8rem' },
  32:   { bg: '#f67c5f', color: '#f9f6f2', fontSize: '1.8rem' },
  64:   { bg: '#f65e3b', color: '#f9f6f2', fontSize: '1.8rem' },
  128:  { bg: '#edcf72', color: '#f9f6f2', fontSize: '1.5rem' },
  256:  { bg: '#edcc61', color: '#f9f6f2', fontSize: '1.5rem' },
  512:  { bg: '#edc850', color: '#f9f6f2', fontSize: '1.5rem' },
  1024: { bg: '#edc53f', color: '#f9f6f2', fontSize: '1.2rem' },
  2048: { bg: '#edc22e', color: '#f9f6f2', fontSize: '1.2rem' },
});

/** Fallback style for values beyond 2048 */
export const TILE_DEFAULT_STYLE = Object.freeze({
  bg: '#3c3a32',
  color: '#f9f6f2',
  fontSize: '1rem',
});

/**
 * CSS custom properties for the dark theme.
 */
export const THEME = Object.freeze({
  bgPrimary: '#0a0e17',
  bgCard: '#1a2234',
  borderColor: '#2a3a52',
  textPrimary: '#e8eaf0',
  textSecondary: '#8892a4',
  accentColor: '#4fc3f7',
  gridBg: '#1a2234',
  cellBg: '#0d1220',
  overlayBg: 'rgba(10, 14, 23, 0.85)',
});

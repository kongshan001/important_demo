/**
 * Game Configuration and Theme Constants
 *
 * Central module for all game constants, enumerations, and theme colors.
 * No dependencies on DOM or external state.
 *
 * @module config
 */

'use strict';

/* ============================================
   GRID & RENDERING CONSTANTS
   ============================================ */

/** Size of each grid cell in pixels */
export const CELL_SIZE = 20;

/** Number of columns on the game board */
export const COLS = 20;

/** Number of rows on the game board */
export const ROWS = 20;

/** Canvas width in pixels */
export const CANVAS_WIDTH = COLS * CELL_SIZE;

/** Canvas height in pixels */
export const CANVAS_HEIGHT = ROWS * CELL_SIZE;

/* ============================================
   GAME MECHANICS CONSTANTS
   ============================================ */

/** Initial movement interval in milliseconds (speed at level 1) */
export const BASE_INTERVAL = 150;

/** Speed reduction per level in milliseconds */
export const SPEED_DECREMENT = 12;

/** Minimum movement interval in milliseconds (fastest speed) */
export const MIN_INTERVAL = 50;

/** Number of food items needed to advance one level */
export const FOOD_PER_LEVEL = 5;

/** Initial snake length (number of segments) */
export const INITIAL_SNAKE_LENGTH = 3;

/** Points awarded per food eaten */
export const POINTS_PER_FOOD = 10;

/* ============================================
   ENUMERATIONS
   ============================================ */

/**
 * Game state enumeration.
 * @readonly
 * @enum {string}
 */
export const GameState = {
  WAITING: 'WAITING',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
};

/**
 * Direction enumeration with delta values for movement.
 * @readonly
 * @enum {{dx: number, dy: number}}
 */
export const Direction = {
  UP:    { dx:  0, dy: -1 },
  DOWN:  { dx:  0, dy:  1 },
  LEFT:  { dx: -1, dy:  0 },
  RIGHT: { dx:  1, dy:  0 },
};

/**
 * Map of opposite directions used to prevent 180-degree reversal.
 * @readonly
 * @enum {string}
 */
export const OPPOSITE = {
  UP:    'DOWN',
  DOWN:  'UP',
  LEFT:  'RIGHT',
  RIGHT: 'LEFT',
};

/* ============================================
   THEME: Color Configuration
   ============================================ */

/**
 * Centralized color theme object.
 * All rendering colors should reference this object rather than hardcoding values.
 * This enables future skinning/theming support.
 *
 * @readonly
 */
export const THEME = {
  /** Background fill color for the game board */
  background: '#111827',

  /** Grid line color */
  gridLine: '#1a2436',

  /** Snake head fill color */
  snakeHead: '#22c55e',

  /**
   * Compute body segment color with fade toward tail.
   * @param {number} index - Segment index (1-based from head).
   * @param {number} total - Total number of segments.
   * @returns {string} CSS color string.
   */
  snakeBody(index, total) {
    const t = index / total;
    const green = Math.round(197 - t * 40);
    return 'rgb(34,' + green + ',94)';
  },

  /** Food fill color */
  food: '#ef4444',

  /** Food glow shadow color */
  foodGlow: '#ef4444',

  /** Food highlight spot color */
  foodHighlight: 'rgba(255, 255, 255, 0.3)',

  /** Snake eye color */
  eye: '#ffffff',
};

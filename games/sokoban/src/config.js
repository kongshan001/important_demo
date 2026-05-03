/**
 * @fileoverview Sokoban game configuration constants.
 * All game-wide constants are centralized here for easy tuning.
 */

/** Grid cell types used in level data */
export const CELL = {
  WALL: '#',
  FLOOR: ' ',
  TARGET: '.',
  BOX: '$',
  PLAYER: '@',
  PLAYER_ON_TARGET: '+',
  BOX_ON_TARGET: '*',
};

/** Game state machine states */
export const GAME_STATE = {
  LEVEL_SELECT: 'LEVEL_SELECT',
  PLAYING: 'PLAYING',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  PAUSED: 'PAUSED',
};

/** Movement directions */
export const DIRECTION = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
};

/** Input action types */
export const ACTION = {
  MOVE_UP: 'MOVE_UP',
  MOVE_DOWN: 'MOVE_DOWN',
  MOVE_LEFT: 'MOVE_LEFT',
  MOVE_RIGHT: 'MOVE_RIGHT',
  UNDO: 'UNDO',
  REDO: 'REDO',
  RESET: 'RESET',
  SELECT_LEVEL: 'SELECT_LEVEL',
  PAUSE: 'PAUSE',
};

/** Canvas and rendering constants */
export const RENDER = {
  CELL_SIZE: 48,
  CANVAS_PADDING: 20,
  WALL_COLOR: '#2c3e50',
  WALL_BORDER_COLOR: '#1a252f',
  FLOOR_COLOR: '#1a1a2e',
  TARGET_COLOR: '#e74c3c',
  TARGET_GLOW_ALPHA: 0.6,
  BOX_COLOR: '#e67e22',
  BOX_ON_TARGET_COLOR: '#2ecc71',
  PLAYER_COLOR: '#3498db',
  PLAYER_BORDER_COLOR: '#2980b9',
  BG_COLOR: '#0f0f23',
  GRID_LINE_COLOR: 'rgba(255, 255, 255, 0.03)',
};

/** Animation timing (milliseconds) */
export const ANIM = {
  MOVE_DURATION: 100,
  PARTICLE_LIFETIME: 1500,
  LEVEL_FADE_DURATION: 400,
  WIN_CELEBRATION_DURATION: 3000,
  TARGET_PULSE_SPEED: 0.003,
};

/** Particle system configuration */
export const PARTICLE = {
  MAX_PARTICLES: 200,
  BOX_ON_TARGET_COUNT: 15,
  WIN_CELEBRATION_COUNT: 80,
  MIN_SPEED: 40,
  MAX_SPEED: 160,
  MIN_SIZE: 2,
  MAX_SIZE: 5,
  GRAVITY: 120,
  LIFETIME: 1500,
  COLORS: ['#e74c3c', '#e67e22', '#f1c40f', '#2ecc71', '#3498db', '#9b59b6'],
};

/** localStorage keys */
export const STORAGE = {
  BEST_SCORES_PREFIX: 'sokoban_best_',
  UNLOCKED_PREFIX: 'sokoban_unlocked_',
};

/** UI text constants */
export const UI_TEXT = {
  GAME_TITLE: 'SOKOBAN',
  LEVEL_SELECT_TITLE: 'SELECT LEVEL',
  PRESS_KEY_HINT: 'Press number key to select',
  MOVES_LABEL: 'Moves',
  BEST_LABEL: 'Best',
  CONTROLS: 'WASD/Arrows: Move | Z: Undo | Y: Redo | R: Reset | ESC: Levels',
};

/** Wall rendering 3D effect offset */
export const WALL_3D = {
  DEPTH: 4,
  HIGHLIGHT: 'rgba(255,255,255,0.08)',
  SHADOW: 'rgba(0,0,0,0.3)',
};

/** Box rendering constants */
export const BOX_RENDER = {
  MARGIN: 4,
  INNER_DETAIL_OFFSET: 4,
  INNER_DETAIL_INSET: 8,
  LINE_WIDTH: 2,
  ON_TARGET_STROKE: 'rgba(255,255,255,0.3)',
  OFF_TARGET_STROKE: 'rgba(0,0,0,0.3)',
  ON_TARGET_CROSS: 'rgba(255,255,255,0.2)',
  OFF_TARGET_CROSS: 'rgba(0,0,0,0.2)',
};

/** Player rendering constants */
export const PLAYER_RENDER = {
  RADIUS_RATIO: 0.35,
  GLOW_EXTRA: 6,
  GLOW_COLOR: 'rgba(52, 152, 219, 0.2)',
  EYE_OFFSET_RATIO: 0.3,
  EYE_Y_OFFSET_RATIO: 0.5,
  EYE_RADIUS_RATIO: 0.15,
  EYE_COLOR: '#fff',
  BORDER_WIDTH: 2,
  PUPIL_COLOR: '#000',
};

/** Target rendering constants */
export const TARGET_RENDER = {
  BASE_RADIUS_RATIO: 0.15,
  PULSE_RADIUS_RATIO: 0.05,
  GLOW_EXTRA: 4,
  INNER_COLOR_TEMPLATE: 'rgba(231, 76, 60, %s)',
  OUTER_COLOR_TEMPLATE: 'rgba(231, 76, 60, %s)',
};

/** Level select screen layout */
export const LEVEL_SELECT_LAYOUT = {
  COLS: 4,
  BTN_SIZE: 70,
  GAP: 16,
  START_Y: 90,
  TITLE_Y: 50,
  TITLE_FONT: 'bold 28px "Courier New", monospace',
  TITLE_COLOR: '#3498db',
  LEVEL_NUM_FONT: 'bold 20px "Courier New", monospace',
  BEST_SCORE_FONT: '11px "Courier New", monospace',
  LOCK_FONT: '18px "Courier New", monospace',
  INSTRUCTION_FONT: '13px "Courier New", monospace',
  INSTRUCTION_Y_OFFSET: 30,
  BTN_BG_UNLOCKED: '#1a1a3e',
  BTN_BG_LOCKED: '#0a0a1e',
  BTN_BORDER_UNLOCKED: '#3498db',
  BTN_BORDER_LOCKED: '#333',
  TEXT_UNLOCKED: '#ecf0f1',
  TEXT_LOCKED: '#555',
  BEST_SCORE_COLOR: '#2ecc71',
  LOCK_COLOR: '#555',
  INSTRUCTION_COLOR: '#7f8c8d',
  LEVEL_NUM_Y_OFFSET: -4,
  BEST_SCORE_Y_OFFSET: 14,
  LOCK_Y_OFFSET: 12,
};

/** Overlay constants */
export const OVERLAY = {
  PAUSE_BG: 'rgba(0, 0, 0, 0.6)',
  PAUSE_TEXT_COLOR: '#ecf0f1',
  PAUSE_TITLE_FONT: 'bold 32px "Courier New", monospace',
  PAUSE_HINT_FONT: '14px "Courier New", monospace',
  PAUSE_HINT_COLOR: '#7f8c8d',
  PAUSE_HINT_Y_OFFSET: 30,
  COMPLETE_BG: 'rgba(0, 0, 0, 0.5)',
  COMPLETE_TITLE_COLOR: '#2ecc71',
  COMPLETE_TITLE_FONT: 'bold 36px "Courier New", monospace',
  COMPLETE_TITLE_Y_OFFSET: -30,
  COMPLETE_INFO_COLOR: '#ecf0f1',
  COMPLETE_INFO_FONT: '18px "Courier New", monospace',
  COMPLETE_INFO_Y_OFFSET: 10,
  COMPLETE_BEST_COLOR: '#f1c40f',
  COMPLETE_BEST_Y_OFFSET: 36,
  COMPLETE_HINT_FONT: '13px "Courier New", monospace',
  COMPLETE_HINT_COLOR: '#7f8c8d',
  COMPLETE_HINT_Y_OFFSET: 70,
};

/** Fade transition */
export const FADE = {
  LEVEL_FADE_DURATION: 400,
  FADE_IN_COLOR: 'rgba(0, 0, 0, 1)',
};

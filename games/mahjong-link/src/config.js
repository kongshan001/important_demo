// All game constants centralized here. Zero magic numbers elsewhere.

export const GAME_STATE = {
  READY: 'READY',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
};

export const ACTION = {
  START: 'START',
  PAUSE: 'PAUSE',
  RESUME: 'RESUME',
  RESET: 'RESET',
  HINT: 'HINT',
  SHUFFLE: 'SHUFFLE',
  SELECT_TILE: 'SELECT_TILE',
  NONE: 'NONE',
};

export const LEVELS = [
  { level: 1, rows: 4, cols: 6, patternCount: 6, timeLimit: 180 },
  { level: 2, rows: 6, cols: 8, patternCount: 8, timeLimit: 160 },
  { level: 3, rows: 8, cols: 10, patternCount: 10, timeLimit: 140 },
  { level: 4, rows: 8, cols: 12, patternCount: 12, timeLimit: 120 },
];

export const GRID = {
  EMPTY: 0,
  MIN_PATTERN: 1,
  PADDING: 1, // virtual border around the grid for pathfinding
};

export const RULE = {
  MAX_TURNS: 2,
  COMBO_TIMEOUT_MS: 3000,
  MAX_HINTS: 3,
  MAX_SHUFFLES: 2,
  SHUFFLE_ATTEMPTS: 100,
  GRID_GENERATE_ATTEMPTS: 100,
};

export const SCORE = {
  BASE_MATCH: 100,
  COMBO_MULTIPLIER: 0.5, // extra multiplier per combo level
  TIME_BONUS_FACTOR: 10, // remaining seconds * this factor
  HINT_PENALTY: 50,
};

export const RENDER = {
  TILE_SIZE: 56,
  TILE_GAP: 4,
  TILE_RADIUS: 8,
  BORDER_PADDING: 12,
  SELECTION_BORDER_WIDTH: 3,
  PATH_LINE_WIDTH: 4,
  PATH_GLOW_WIDTH: 8,
  FONT_SIZE_TILE: 28,
  FONT_SIZE_OVERLAY_TITLE: 48,
  FONT_SIZE_OVERLAY_SUB: 24,
  FONT_SIZE_COMBO: 36,
  PARTICLE_SIZE: 4,
  PARTICLE_COUNT_REMOVE: 12,
  PARTICLE_COUNT_COMBO: 20,
  PARTICLE_COUNT_CELEBRATION: 50,
};

export const ANIM = {
  REMOVE_DURATION_MS: 400,
  PATH_DISPLAY_MS: 500,
  OVERLAY_FADE_MS: 300,
  COMBO_DISPLAY_MS: 1500,
  SELECTION_PULSE_SPEED: 3,
};

export const PARTICLE = {
  REMOVE_SPEED: 120,
  REMOVE_LIFE: 0.6,
  COMBO_SPEED: 80,
  COMBO_LIFE: 0.8,
  CELEBRATION_SPEED: 200,
  CELEBRATION_LIFE: 1.5,
  MIN_SIZE: 2,
  MAX_SIZE: 6,
  GRAVITY: 100,
};

export const THEME = {
  BG: '#0a0a1a',
  CANVAS_BG: '#12122a',
  TILE_BG: '#1e1e3e',
  TILE_BORDER: '#3a3a6a',
  TILE_HOVER: '#2a2a5a',
  SELECTED_BG: '#2a4a6a',
  SELECTED_BORDER: '#6ab4ff',
  PATH_COLOR: '#6ab4ff',
  PATH_GLOW: 'rgba(106, 180, 255, 0.3)',
  OVERLAY_BG: 'rgba(10, 10, 26, 0.85)',
  TEXT_PRIMARY: '#e0e0e0',
  TEXT_ACCENT: '#7eb8ff',
  TEXT_COMBO: '#ffcc44',
  COMBO_FLASH: 'rgba(255, 204, 68, 0.15)',
  PAUSED_OVERLAY: 'rgba(10, 10, 26, 0.7)',
};

export const UI_TEXT = {
  READY_TITLE: 'Mahjong Link',
  READY_SUB: 'Press Enter or Click to Start',
  PAUSED_TITLE: 'Paused',
  PAUSED_SUB: 'Press P to Resume',
  GAME_OVER_TITLE: 'Game Over',
  GAME_OVER_SUB_PREFIX: 'Score: ',
  LEVEL_COMPLETE_TITLE_PREFIX: 'Level ',
  LEVEL_COMPLETE_TITLE_SUFFIX: ' Complete!',
  LEVEL_COMPLETE_SCORE_PREFIX: 'Score: ',
  LEVEL_COMPLETE_TIME_BONUS_PREFIX: 'Time Bonus: +',
};

export const PATTERN_THEMES = {
  emoji: [
    '★', // star
    '♦', // diamond
    '♣', // club
    '♠', // spade
    '♥', // heart
    '●', // circle
    '▲', // triangle
    '■', // square
    '✶', // six-pointed star
    '✦', // four-pointed star
    '◆', // small diamond
    '✿', // flower
  ],
};

export const STORAGE = {
  HIGH_SCORE_KEY: 'mahjong_link_high_score',
};

export const INPUT = {
  KEY_HINT: 'KeyH',
  KEY_SHUFFLE: 'KeyS',
  KEY_PAUSE: 'KeyP',
  KEY_RESET: 'KeyR',
  KEY_START: 'Enter',
};

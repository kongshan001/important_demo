/**
 * @fileoverview Central configuration for Tic-Tac-Toe game.
 * All magic numbers, colors, sizes, and durations are defined here.
 * No hardcoded values should appear in any other module.
 */

// ── Player markers ──────────────────────────────────────────────────
/** @enum {string} */
export const PLAYER = {
  X: 'X',
  O: 'O',
};

/** @enum {string|null} */
export const CELL_EMPTY = null;

// ── Board geometry ──────────────────────────────────────────────────
/** Number of rows and columns */
export const BOARD_SIZE = 3;
/** Total number of cells */
export const TOTAL_CELLS = BOARD_SIZE * BOARD_SIZE;

// ── Canvas dimensions ───────────────────────────────────────────────
export const CANVAS_WIDTH = 480;
export const CANVAS_HEIGHT = 480;
export const CANVAS_PADDING = 40;

// ── Cell metrics (computed) ─────────────────────────────────────────
/** Width/height of a single cell in pixels */
export const CELL_SIZE = (CANVAS_WIDTH - 2 * CANVAS_PADDING) / BOARD_SIZE;
/** Half cell size for centering */
export const HALF_CELL = CELL_SIZE / 2;
/** Canvas center X coordinate */
export const CANVAS_CENTER_X = CANVAS_WIDTH / 2;
/** Canvas center Y coordinate */
export const CANVAS_CENTER_Y = CANVAS_HEIGHT / 2;

// ── Grid line styling ───────────────────────────────────────────────
export const GRID_LINE_WIDTH = 3;
export const GRID_LINE_COLOR = '#4a4a6a';

// ── Marker styling ──────────────────────────────────────────────────
export const MARKER_X_COLOR = '#4fc3f7';
export const MARKER_O_COLOR = '#ef5350';
export const MARKER_LINE_WIDTH = 5;
export const MARKER_PADDING = 18;
export const MARKER_FONT_SIZE = 14;

// ── Win line styling ────────────────────────────────────────────────
export const WIN_LINE_COLOR = '#ffeb3b';
export const WIN_LINE_WIDTH = 6;
export const WIN_LINE_GLOW_COLOR = 'rgba(255, 235, 59, 0.4)';
export const WIN_LINE_GLOW_BLUR = 15;
export const WIN_LINE_PULSE_SPEED = 0.05;

// ── Animation durations (milliseconds) ──────────────────────────────
export const MARKER_ANIM_DURATION = 300;
export const WIN_LINE_ANIM_DURATION = 500;
export const PARTICLE_LIFETIME = 1200;
export const AI_THINK_DELAY = 500;

// ── Particle configuration ──────────────────────────────────────────
export const PARTICLE_COUNT_WIN = 40;
export const PARTICLE_COUNT_DRAW = 20;
export const PARTICLE_MIN_SPEED = 1.5;
export const PARTICLE_MAX_SPEED = 5;
export const PARTICLE_GRAVITY = 0.08;
export const PARTICLE_FADE_RATE = 0.015;
export const PARTICLE_MIN_SIZE = 3;
export const PARTICLE_MAX_SIZE = 7;

/** Colors used for victory particles */
export const PARTICLE_COLORS_WIN = [
  '#ffeb3b', '#ff9800', '#4fc3f7', '#ef5350', '#66bb6a', '#ab47bc',
];

/** Colors used for draw particles */
export const PARTICLE_COLORS_DRAW = [
  '#a0a0a0', '#808080', '#c0c0c0',
];

// ── Game state machine states ───────────────────────────────────────
/** @enum {string} */
export const GAME_STATE = {
  MODE_SELECT: 'MODE_SELECT',
  PLAYING: 'PLAYING',
  AI_THINKING: 'AI_THINKING',
  GAME_OVER: 'GAME_OVER',
};

// ── Game mode ───────────────────────────────────────────────────────
/** @enum {string} */
export const GAME_MODE = {
  PVP: 'PVP',
  AI: 'AI',
};

// ── Mode select button geometry ─────────────────────────────────────
export const MODE_BTN_WIDTH = 280;
export const MODE_BTN_HEIGHT = 56;
export const MODE_BTN_GAP = 20;
export const MODE_BTN_BORDER_RADIUS = 8;
export const MODE_BTN_TEXT_COLOR = '#e0e0e0';
export const MODE_BTN_BG_COLOR = '#0f3460';
export const MODE_BTN_HOVER_BG = '#1a5a9a';
export const MODE_BTN_BORDER_COLOR = '#2a4a7a';
export const MODE_BTN_LINE_WIDTH = 2;
export const MODE_BTN_FONT_FAMILY = '"Segoe UI", sans-serif';

// ── Score display ───────────────────────────────────────────────────
export const SCORE_KEY_X = 'tictactoe_score_x';
export const SCORE_KEY_O = 'tictactoe_score_o';
export const SCORE_KEY_DRAW = 'tictactoe_score_draw';

// ── Result overlay ──────────────────────────────────────────────────
export const OVERLAY_BG_COLOR = 'rgba(10, 10, 30, 0.7)';
export const RESULT_TEXT_COLOR = '#ffeb3b';
export const RESULT_FONT_SIZE = 32;
export const RESULT_SUB_FONT_SIZE = 18;
export const RESULT_SUB_COLOR = '#a0a0a0';
export const OVERLAY_RESULT_FONT_FAMILY = '"Segoe UI", sans-serif';
export const OVERLAY_SUB_FONT_FAMILY = '"Segoe UI", sans-serif';
export const RESULT_TEXT_Y_OFFSET = -20;
export const RESULT_SUB_Y_OFFSET = 25;

// ── Keyboard mappings ───────────────────────────────────────────────
/** @enum {string} */
export const KEY_ACTION = {
  RESTART: 'r',
  UNDO: 'u',
  BACK: 'escape',
};

// ── Undo batch sizes ────────────────────────────────────────────────
export const UNDO_BATCH_PVP = 2;
export const UNDO_BATCH_AI = 2;

// ── UI text strings ─────────────────────────────────────────────────
export const UI_TEXT = {
  MODE_PVP: 'Player vs Player',
  MODE_AI: 'Player vs AI',
  TURN_X: 'Current turn: X',
  TURN_O: 'Current turn: O',
  AI_THINKING: 'AI is thinking...',
  WIN_X: 'X Wins!',
  WIN_O: 'O Wins!',
  DRAW: 'Draw!',
  PRESS_R: 'Press R to restart',
  PRESS_U: 'Press U to undo',
  PRESS_ESC: 'Press ESC to go back',
  CLICK_TO_RESTART: 'Click or press R to restart',
  PRESS_ESC_HINT: 'Press ESC to return to menu',
  SCORE_X: 'Player X',
  SCORE_O: 'Player O',
  SCORE_DRAW: 'Draws',
  CLEAR_SCORE: 'Press C to clear scores',
  KEY_C: 'c',
};

// ── Minimax scoring ─────────────────────────────────────────────────
export const MINIMAX_WIN_SCORE = 10;
export const MINIMAX_LOSE_SCORE = -10;
export const MINIMAX_DRAW_SCORE = 0;

// ── Background colors (dark theme) ──────────────────────────────────
export const BG_COLOR = '#1a1a2e';
export const PANEL_BG = '#0f3460';
export const CELL_HOVER_COLOR = 'rgba(255, 255, 255, 0.06)';

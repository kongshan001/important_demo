/**
 * @fileoverview Game configuration constants for Tetris.
 * All magic numbers and tuning parameters live here.
 */

/** Number of columns in the playfield */
export const COLS = 10;

/** Number of visible rows in the playfield */
export const ROWS = 20;

/** Number of hidden rows above the visible area (for piece spawning) */
export const HIDDEN_ROWS = 2;

/** Total rows including hidden area */
export const TOTAL_ROWS = ROWS + HIDDEN_ROWS;

/** Size of each cell in pixels */
export const CELL_SIZE = 30;

/** Width of the playfield canvas in pixels */
export const CANVAS_WIDTH = COLS * CELL_SIZE;

/** Height of the playfield canvas in pixels */
export const CANVAS_HEIGHT = ROWS * CELL_SIZE;

/** Size of the next-piece preview cell */
export const PREVIEW_CELL_SIZE = 20;

/** Dimensions of the next-piece preview canvas */
export const PREVIEW_CANVAS_SIZE = PREVIEW_CELL_SIZE * 4 + 10;

/** Number of rows to clear before leveling up */
export const LINES_PER_LEVEL = 10;

/** Score values for clearing 1, 2, 3, or 4 lines (multiplied by level) */
export const LINE_SCORES = [0, 100, 300, 500, 800];

/** Points awarded per soft-drop cell */
export const SOFT_DROP_SCORE = 1;

/** Points awarded per hard-drop cell */
export const HARD_DROP_SCORE = 2;

/** Spawn X position (centered) */
export const SPAWN_X = Math.floor(COLS / 2) - 1;

/** Spawn Y position (in hidden area) */
export const SPAWN_Y = 0;

/**
 * Calculate the drop interval in milliseconds for a given level.
 * Uses the classic NES Tetris speed curve.
 * @param {number} level - Current game level (1-based)
 * @returns {number} Milliseconds between automatic drops
 */
export function getDropInterval(level) {
  return Math.pow(0.8 - ((level - 1) * 0.007), level - 1) * 1000;
}

/** Default drop interval at level 1 */
export const DEFAULT_DROP_INTERVAL = getDropInterval(1);

/** Game state enum */
export const GameState = {
  WAITING: 'WAITING',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
};

/** Colors for each tetromino type (neon theme) */
export const PIECE_COLORS = {
  I: '#00f0f0', // cyan
  O: '#f0f000', // yellow
  T: '#a000f0', // purple
  S: '#00f000', // green
  Z: '#f00000', // red
  J: '#0000f0', // blue
  L: '#f0a000', // orange
};

/** Ghost piece opacity */
export const GHOST_OPACITY = 0.2;

/** Grid line color */
export const GRID_COLOR = 'rgba(50, 50, 100, 0.3)';

/** Background color of the playfield */
export const BG_COLOR = '#0d0d1a';

/** Locked piece border color */
export const LOCKED_BORDER_COLOR = 'rgba(255, 255, 255, 0.15)';

/** Input configuration (DAS - Delayed Auto Shift) */
export const INPUT_CONFIG = {
  /** Delay in ms before auto-repeat starts after initial key press */
  DAS_DELAY: 170,
  /** Interval in ms between auto-repeat moves once DAS is active */
  DAS_RATE: 50,
};

/** Particle configuration */
export const PARTICLE_CONFIG = {
  /** Number of particles per cleared cell */
  PARTICLES_PER_CELL: 3,
  /** Number of particles spawned on game over */
  GAME_OVER_COUNT: 50,
  /** Maximum particles before dead-particle cleanup triggers */
  MAX_PARTICLES: 200,
  /** Minimum particle speed */
  MIN_SPEED: 50,
  /** Maximum particle speed */
  MAX_SPEED: 200,
  /** Particle lifetime in seconds */
  LIFETIME: 0.8,
  /** Particle size range */
  MIN_SIZE: 2,
  MAX_SIZE: 5,
  /** Gravity applied to particles */
  GRAVITY: 300,
};

/** Wall kick data for SRS (Super Rotation System) */
export const WALL_KICK_DATA = {
  /** Kick offsets for J, L, S, T, Z pieces */
  JLSTZ: {
    '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  },
  /** Kick offsets for I piece */
  I: {
    '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
    '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    '3>0': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    '0>3': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  },
};

/** LocalStorage key for high score */
export const HIGH_SCORE_KEY = 'tetris_high_score';

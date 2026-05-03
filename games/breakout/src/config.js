/**
 * config.js - Game constants and level data
 *
 * All magic numbers live here so game logic files stay clean.
 * Level definitions use a grid of digits where each digit is the
 * brick durability (1-3).  0 means empty cell.
 */

// ── Canvas ──────────────────────────────────────────────
export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 600;

// ── Paddle ──────────────────────────────────────────────
export const PADDLE_WIDTH = 120;
export const PADDLE_HEIGHT = 14;
export const PADDLE_Y_OFFSET = 40;          // from canvas bottom
export const PADDLE_SPEED = 8;              // keyboard movement per frame
export const PADDLE_COLOR = '#5078ff';
export const PADDLE_WIDEN_FACTOR = 1.6;     // multiplier for Widen power-up
export const PADDLE_WIDEN_DURATION = 8000;  // ms

// ── Ball ────────────────────────────────────────────────
export const BALL_RADIUS = 8;
export const BALL_SPEED = 5;
export const BALL_SPEED_MAX = 9;
export const BALL_SLOW_FACTOR = 0.6;
export const BALL_SLOW_DURATION = 6000;     // ms
export const BALL_COLOR = '#ffffff';

// ── Brick ───────────────────────────────────────────────
export const BRICK_ROWS = 6;
export const BRICK_COLS = 10;
export const BRICK_WIDTH = 70;
export const BRICK_HEIGHT = 24;
export const BRICK_PADDING = 4;
export const BRICK_OFFSET_TOP = 60;
export const BRICK_OFFSET_LEFT = 20;

// Colors per durability level (index = durability - 1)
export const BRICK_COLORS = ['#50fa7b', '#ffcc40', '#ff5555'];
// Score per durability level
export const BRICK_SCORES = [10, 20, 40];

// ── Particles ───────────────────────────────────────────
export const PARTICLES_PER_BRICK = 12;
export const PARTICLE_MAX_TOTAL = 200;
export const PARTICLE_LIFE_MIN = 20;   // frames
export const PARTICLE_LIFE_MAX = 50;   // frames
export const PARTICLE_SPEED_MIN = 1;
export const PARTICLE_SPEED_MAX = 4;

// ── Powerups ────────────────────────────────────────────
export const POWERUP_DROP_CHANCE = 0.15;   // 15 % per brick
export const POWERUP_WIDTH = 28;
export const POWERUP_HEIGHT = 16;
export const POWERUP_FALL_SPEED = 2.5;
export const POWERUP_COLORS = {
  widen: '#50fa7b',
  multiball: '#ff79c6',
  slow: '#8be9fd',
};
export const POWERUP_TYPES = ['widen', 'multiball', 'slow'];

// ── Lives ───────────────────────────────────────────────
export const INITIAL_LIVES = 3;

// ── Combo ───────────────────────────────────────────────
export const COMBO_TIMEOUT = 2000;   // ms window to keep combo alive
export const COMBO_BONUS_FACTOR = 0.5; // extra score = base * combo * factor

// ── Level definitions ───────────────────────────────────
// Each level: { grid: number[][], ballSpeed, paddleWidth }
// grid values: 0=empty, 1/2/3=durability
export const LEVELS = [
  {
    name: 'Level 1',
    ballSpeed: 4.5,
    paddleWidth: 130,
    grid: [
      [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
      [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
    ],
  },
  {
    name: 'Level 2',
    ballSpeed: 5.5,
    paddleWidth: 110,
    grid: [
      [2, 1, 1, 1, 2, 2, 1, 1, 1, 2],
      [1, 2, 1, 1, 1, 1, 1, 1, 2, 1],
      [1, 1, 2, 1, 1, 1, 1, 2, 1, 1],
      [1, 1, 1, 2, 2, 2, 2, 1, 1, 1],
      [1, 1, 2, 1, 1, 1, 1, 2, 1, 1],
      [1, 2, 1, 1, 1, 1, 1, 1, 2, 1],
    ],
  },
  {
    name: 'Level 3',
    ballSpeed: 6.5,
    paddleWidth: 90,
    grid: [
      [3, 2, 2, 2, 2, 2, 2, 2, 2, 3],
      [2, 3, 2, 2, 2, 2, 2, 2, 3, 2],
      [2, 2, 3, 2, 3, 3, 2, 3, 2, 2],
      [2, 2, 2, 3, 2, 2, 3, 2, 2, 2],
      [2, 2, 3, 2, 3, 3, 2, 3, 2, 2],
      [2, 3, 2, 2, 2, 2, 2, 2, 3, 2],
      [3, 2, 2, 2, 2, 2, 2, 2, 2, 3],
    ],
  },
];

// ── Colors (dark theme) ─────────────────────────────────
export const COLOR = {
  bg: '#0d0d18',
  ui: '#b0b8d0',
  uiDim: '#606888',
  accent: '#5078ff',
  score: '#ffcc40',
  lives: '#ff5555',
};

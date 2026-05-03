/**
 * @fileoverview Pac-Man game configuration constants.
 * All game-wide constants are centralized here for easy tuning.
 * Zero magic numbers -- every numeric/literal value used in the game
 * must be defined here or computed from values defined here.
 */

/** Maze cell types used in level map data */
export const CELL = {
  WALL: '#',
  DOT: '.',
  POWER_PELLET: 'o',
  EMPTY: ' ',
  GHOST_DOOR: '-',
  PLAYER_START: 'P',
  GHOST_START: 'G',
};

/** Game state machine states */
export const GAME_STATE = {
  READY: 'READY',
  PLAYING: 'PLAYING',
  DYING: 'DYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
};

/** Movement directions as grid offsets */
export const DIRECTION = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
  NONE: { x: 0, y: 0 },
};

/** Input action types */
export const ACTION = {
  MOVE_UP: 'MOVE_UP',
  MOVE_DOWN: 'MOVE_DOWN',
  MOVE_LEFT: 'MOVE_LEFT',
  MOVE_RIGHT: 'MOVE_RIGHT',
  PAUSE: 'PAUSE',
  RESET: 'RESET',
  CONFIRM: 'CONFIRM',
};

/** Ghost behaviour modes */
export const GHOST_MODE = {
  SCATTER: 'SCATTER',
  CHASE: 'CHASE',
  FRIGHTENED: 'FRIGHTENED',
  EATEN: 'EATEN',
  IN_HOUSE: 'IN_HOUSE',
  LEAVING_HOUSE: 'LEAVING_HOUSE',
};

/** Ghost personality identifiers */
export const GHOST_PERSONALITY = {
  BLINKY: 'BLINKY',
  PINKY: 'PINKY',
  INKY: 'INKY',
  CLYDE: 'CLYDE',
};

/** Ghost personality name array (used for assigning personalities to ghosts in order) */
export const GHOST_NAMES = ['BLINKY', 'PINKY', 'INKY', 'CLYDE'];

/** Score values for various events */
export const SCORE = {
  DOT: 10,
  POWER_PELLET: 50,
  GHOST_BASE: 200,
  GHOST_MULTIPLIER: 2,
  GHOST_MAX_MULTIPLIER: 8,
};

/** Lives configuration */
export const LIVES = {
  INITIAL: 3,
  MIN: 0,
  MAX: 5,
};

/** Dark theme colour palette (defined before RENDER so RENDER can reference it) */
export const THEME = {
  BG: '#0f0f23',
  PANEL_BG: '#111128',
  BORDER: '#1a1a3e',
  TEXT_PRIMARY: '#ecf0f1',
  TEXT_SECONDARY: '#7f8c8d',
  TEXT_DIM: '#555555',
  ACCENT: '#f1c40f',
  ACCENT_GLOW: 'rgba(241, 196, 15, 0.5)',
  SUCCESS: '#2ecc71',
  DANGER: '#e74c3c',
  WALL_FILL: '#1a1a6e',
  WALL_STROKE: '#2a2aae',
};

/** Animation timing constants (milliseconds) */
export const ANIM = {
  PACMAN_MOVE_INTERVAL: 150,
  GHOST_MOVE_INTERVAL: 180,
  GHOST_FRIGHTENED_INTERVAL: 250,
  GHOST_EATEN_INTERVAL: 80,
  POWER_PELLET_DURATION: 8000,
  GHOST_MODE_SWITCH_INTERVAL: 20000,
  GHOST_MODE_SCATTER_DURATION: 7000,
  DYING_DURATION: 1500,
  READY_DURATION: 2000,
  LEVEL_COMPLETE_DURATION: 2000,
  GHOST_LEAVE_HOUSE_DELAY: 3000,
  PARTICLE_LIFETIME: 1000,
  SCORE_FLOAT_LIFETIME: 1500,
  POWER_FLASH_DURATION: 200,
};

/** Canvas and rendering constants */
export const RENDER = {
  CELL_SIZE: 20,
  CANVAS_PADDING: 10,
  /** Colors derived from THEME to avoid duplication */
  BG_COLOR: THEME.BG,
  WALL_COLOR: THEME.WALL_FILL,
  WALL_BORDER_COLOR: THEME.WALL_STROKE,
  WALL_CORNER_RADIUS: 3,
  DOT_COLOR: '#f5deb3',
  DOT_RADIUS: 2,
  POWER_PELLET_RADIUS: 6,
  POWER_PELLET_PULSE_SPEED: 0.005,
  POWER_PELLET_PULSE_SCALE: 0.3,
  POWER_PELLET_GLOW_ALPHA_MIN: 0.3,
  POWER_PELLET_GLOW_ALPHA_RANGE: 0.2,
  POWER_PELLET_GLOW_RADIUS_MULT: 1.5,
  PACMAN_COLOR: THEME.ACCENT,
  PACMAN_RADIUS_RATIO: 0.45,
  PACMAN_MOUTH_SPEED: 0.008,
  PACMAN_MOUTH_MAX: 0.35,
  GHOST_DOOR_COLOR: '#ffb8ff',
  GHOST_DOOR_HEIGHT: 4,
  GHOST_BODY_RATIO: 0.45,
  GHOST_BODY_Y_OFFSET: 0.2,
  GHOST_BOTTOM_Y_OFFSET: 0.8,
  GHOST_WAVE_COUNT: 3,
  GHOST_WAVE_HEIGHT_UP: 4,
  GHOST_WAVE_HEIGHT_DOWN: -2,
  GHOST_EYE_RADIUS: 3,
  GHOST_PUPIL_RADIUS: 1.5,
  GHOST_EYE_SPACING: 3,
  GHOST_PUPIL_OFFSET: 1.5,
  GHOST_FRIGHTENED_EYE_SIZE: 2,
  GHOST_FRIGHTENED_EYE_Y_RATIO: 0.3,
  GHOST_FALLBACK_COLOR: '#ff0000',
  GHOST_SCARED_COLOR: '#2020ff',
  GHOST_FLASH_COLOR: '#ffffff',
  GHOST_FLASH_THRESHOLD: 2000,
  GHOST_FLASH_INTERVAL: 200,
  GHOST_EATEN_COLOR: 'rgba(255,255,255,0.3)',
  GHOST_PUPIL_COLOR: '#0000ff',
  GHOST_WHITE_COLOR: '#ffffff',
  GHOST_FRIGHTENED_EYE_COLOR: '#ffffff',
  GHOST_COLORS: {
    [GHOST_PERSONALITY.BLINKY]: '#ff0000',
    [GHOST_PERSONALITY.PINKY]: '#ffb8ff',
    [GHOST_PERSONALITY.INKY]: '#00ffff',
    [GHOST_PERSONALITY.CLYDE]: '#ffb852',
  },
  GHOST_SCATTER_TARGETS: {
    [GHOST_PERSONALITY.BLINKY]: { x: 25, y: 0 },
    [GHOST_PERSONALITY.PINKY]: { x: 2, y: 0 },
    [GHOST_PERSONALITY.INKY]: { x: 27, y: 30 },
    [GHOST_PERSONALITY.CLYDE]: { x: 0, y: 30 },
  },
  SCORE_FLOAT_Y_OFFSET: 10,
};

/**
 * Ghost house entrance position.
 * Derived from the ghost door positions in the standard maze layout.
 * Used by ghostAI.js and game.js for directing eaten ghosts home.
 */
export const GHOST_HOUSE = {
  ENTRANCE_X: 13,
  ENTRANCE_Y: 14,
};

/** Particle system configuration */
export const PARTICLE = {
  MAX_PARTICLES: 200,
  EAT_DOT_COUNT: 4,
  EAT_GHOST_COUNT: 12,
  DEATH_COUNT: 20,
  MIN_SPEED: 30,
  MAX_SPEED: 120,
  MIN_SIZE: 1,
  MAX_SIZE: 4,
  GRAVITY: 80,
  /** Lifetime references ANIM.PARTICLE_LIFETIME to avoid duplication */
  LIFETIME: ANIM.PARTICLE_LIFETIME,
  DEATH_COLOR: THEME.ACCENT,
  SCORE_FLOAT_COLOR: THEME.ACCENT,
  SCORE_FLOAT_SPEED: 60,
  COLORS: ['#ff0000', '#ffb8ff', '#00ffff', '#ffb852', THEME.ACCENT],
};

/** Input configuration */
export const INPUT = {
  TOUCH_MIN_SWIPE: 30,
};

/** Game loop timing */
export const LOOP = {
  TARGET_FPS: 60,
  FRAME_TIME: 1000 / 60,
  MAX_DT: 50,
};

/** Level progression tuning */
export const LEVEL = {
  SPEED_INCREASE_PER_LEVEL: 0.1,
  GHOST_SPEED_INCREASE_PER_LEVEL: 0.08,
  GHOST_MODE_SWITCH_DECREASE_PER_LEVEL: 1000,
  MIN_MODE_SWITCH_INTERVAL: 8000,
  MAX_LEVEL: 256,
};

/** UI text constants */
export const UI_TEXT = {
  GAME_TITLE: 'PAC-MAN',
  READY_TEXT: 'READY!',
  GAME_OVER_TEXT: 'GAME OVER',
  LEVEL_COMPLETE_TEXT: 'LEVEL COMPLETE!',
  PAUSED_TEXT: 'PAUSED',
  PRESS_ENTER_HINT: 'Press Enter to Start',
  CONTROLS: 'WASD/Arrows: Move | P: Pause | R: Reset | Enter: Start',
  SCORE_LABEL: 'Score',
  HIGH_SCORE_LABEL: 'High Score',
  LIVES_LABEL: 'Lives',
  LEVEL_LABEL: 'LEVEL',
};

/** Overlay drawing constants */
export const OVERLAY = {
  BG_ALPHA: 0.6,
  BG_ALPHA_LIGHT: 0.3,
  TITLE_FONT: 'bold 28px "Courier New", monospace',
  SUBTITLE_FONT: '16px "Courier New", monospace',
  HINT_FONT: '13px "Courier New", monospace',
  TITLE_COLOR: THEME.ACCENT,
  SUBTITLE_COLOR: THEME.TEXT_PRIMARY,
  HINT_COLOR: THEME.TEXT_SECONDARY,
  SCORE_FONT: 'bold 14px "Courier New", monospace',
  SCORE_COLOR: THEME.ACCENT,
};

/** localStorage key */
export const STORAGE = {
  HIGH_SCORE_KEY: 'pacman_high_score',
};

/** Clyde personality distance threshold */
export const CLYDE = {
  CHASE_DISTANCE: 8,
  SCATTER_DISTANCE: 8,
};

/** Pinky ambush offset in grid cells */
export const PINKY = {
  AMBUSH_OFFSET: 4,
};

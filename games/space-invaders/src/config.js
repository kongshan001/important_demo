/**
 * @fileoverview Game configuration constants for Space Invaders.
 * All magic numbers and tuning parameters live here.
 */

// ---------------------------------------------------------------------------
// Canvas Dimensions
// ---------------------------------------------------------------------------

/** Width of the game canvas in pixels */
export const CANVAS_WIDTH = 480;

/** Height of the game canvas in pixels */
export const CANVAS_HEIGHT = 560;

// ---------------------------------------------------------------------------
// Game State Enum
// ---------------------------------------------------------------------------

/** Game state enum */
export const GameState = {
  READY: 'READY',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  RESPAWNING: 'RESPAWNING',
};

// ---------------------------------------------------------------------------
// Player
// ---------------------------------------------------------------------------

/** Player ship horizontal speed in pixels per second */
export const PLAYER_SPEED = 200;

/** Player ship width in pixels */
export const PLAYER_WIDTH = 36;

/** Player ship height in pixels */
export const PLAYER_HEIGHT = 24;

/** Starting number of lives */
export const PLAYER_LIVES = 3;

/** Cooldown between player shots in milliseconds */
export const SHOOT_COOLDOWN = 350;

/** Invincibility duration after being hit in milliseconds */
export const INVINCIBLE_DURATION = 2000;

/** Player Y offset from canvas bottom edge in pixels */
export const PLAYER_BOTTOM_OFFSET = 40;

// ---------------------------------------------------------------------------
// Alien Formation
// ---------------------------------------------------------------------------

/** Number of alien rows */
export const ALIEN_ROWS = 5;

/** Number of alien columns */
export const ALIEN_COLS = 11;

/** Alien type definitions: row range, width, height, score value, color */
export const ALIEN_TYPES = [
  { rowStart: 0, rowEnd: 0, width: 24, height: 16, score: 30, color: '#ff3366' },  // small / top
  { rowStart: 1, rowEnd: 2, width: 28, height: 18, score: 20, color: '#33ff99' },  // medium
  { rowStart: 3, rowEnd: 4, width: 32, height: 20, score: 10, color: '#3399ff' },  // large / bottom
];

/** Horizontal padding between aliens in pixels */
export const ALIEN_H_PADDING = 12;

/** Vertical padding between aliens in pixels */
export const ALIEN_V_PADDING = 10;

/** Base movement interval in milliseconds (time between formation steps) */
export const ALIEN_MOVE_INTERVAL = 800;

/** Distance the formation drops when hitting a side boundary in pixels */
export const ALIEN_DROP_DISTANCE = 16;

/** Speed increase factor applied per level */
export const FORMATION_SPEED_INCREASE_FACTOR = 0.85;

/** Initial Y offset of the formation from the top in pixels */
export const FORMATION_INITIAL_OFFSET_Y = 60;

/** Horizontal step size in pixels per formation move tick */
export const FORMATION_STEP_X = 8;

/** Speed multiplier as aliens are destroyed (fewer = faster) */
export const FORMATION_SPEED_TABLE = [
  1.0,   // 55 aliens
  1.0,   // 50
  0.95,  // 45
  0.9,   // 40
  0.85,  // 35
  0.8,   // 30
  0.7,   // 25
  0.6,   // 20
  0.45,  // 15
  0.35,  // 10
  0.25,  // 5
  0.15,  // 1
];

// ---------------------------------------------------------------------------
// Alien Shooting
// ---------------------------------------------------------------------------

/** Chance per eligible alien per shoot tick (0-1) */
export const ALIEN_SHOOT_CHANCE = 0.015;

/** Maximum alien bullets on screen at once */
export const ALIEN_MAX_BULLETS = 3;

/** Increase in max bullets per level */
export const ALIEN_BULLET_INCREASE_PER_LEVEL = 1;

/** Maximum cap for alien bullets */
export const ALIEN_MAX_BULLETS_CAP = 8;

/** Alien bullet speed in pixels per second */
export const ALIEN_BULLET_SPEED = 160;

/** Interval between alien shoot checks in milliseconds */
export const ALIEN_SHOOT_INTERVAL = 500;

// ---------------------------------------------------------------------------
// Bullets
// ---------------------------------------------------------------------------

/** Player bullet width in pixels */
export const BULLET_WIDTH = 3;

/** Player bullet height in pixels */
export const BULLET_HEIGHT = 10;

/** Player bullet speed in pixels per second */
export const BULLET_SPEED = 400;

/** Alien bullet width in pixels */
export const ALIEN_BULLET_WIDTH = 3;

/** Alien bullet height in pixels */
export const ALIEN_BULLET_HEIGHT = 10;

// ---------------------------------------------------------------------------
// Shields
// ---------------------------------------------------------------------------

/** Number of shields */
export const SHIELD_COUNT = 4;

/** Size of each shield block in pixels */
export const SHIELD_BLOCK_SIZE = 4;

/** Classic Space Invaders shield pattern (1 = block, 0 = empty). 11 wide x 8 tall. */
export const SHIELD_PATTERN = [
  [0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0],
  [0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0],
  [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1],
  [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
];

/** Damage radius in shield blocks when hit */
export const SHIELD_DAMAGE_RADIUS = 1;

/** Y offset of shields from canvas bottom in pixels */
export const SHIELD_Y_OFFSET = 130;

// ---------------------------------------------------------------------------
// UFO
// ---------------------------------------------------------------------------

/** UFO width in pixels */
export const UFO_WIDTH = 36;

/** UFO height in pixels */
export const UFO_HEIGHT = 16;

/** UFO horizontal speed in pixels per second */
export const UFO_SPEED = 100;

/** Possible UFO score values */
export const UFO_SCORES = [50, 100, 150, 300];

/** Minimum time between UFO spawns in milliseconds */
export const UFO_SPAWN_INTERVAL_MIN = 20000;

/** Maximum time between UFO spawns in milliseconds */
export const UFO_SPAWN_INTERVAL_MAX = 30000;

/** UFO Y offset from canvas top in pixels */
export const UFO_Y_OFFSET = 30;

// ---------------------------------------------------------------------------
// Level Progression
// ---------------------------------------------------------------------------

/** Speed multiplier applied per level */
export const LEVEL_SPEED_MULTIPLIER = 0.85;

/** Extra bullets added per level */
export const LEVEL_BULLET_INCREASE = 1;

/** Duration of level complete screen in milliseconds */
export const LEVEL_COMPLETE_DURATION = 2000;

/** Extra rows to drop formation per level */
export const LEVEL_DROP_ROWS = 1;

// ---------------------------------------------------------------------------
// Particles
// ---------------------------------------------------------------------------

/** Number of particles for alien explosion */
export const PARTICLE_ALIEN_COUNT = 8;

/** Number of particles for UFO explosion */
export const PARTICLE_UFO_COUNT = 16;

/** Number of particles for player explosion */
export const PARTICLE_PLAYER_COUNT = 20;

/** Number of particles for shield sparks */
export const PARTICLE_SPARK_COUNT = 4;

/** Particle lifetime in seconds */
export const PARTICLE_LIFE = 0.6;

/** Minimum particle speed */
export const PARTICLE_MIN_SPEED = 40;

/** Maximum particle speed */
export const PARTICLE_MAX_SPEED = 180;

/** Minimum particle size */
export const PARTICLE_MIN_SIZE = 1;

/** Maximum particle size */
export const PARTICLE_MAX_SIZE = 4;

/** Maximum particles before cleanup */
export const PARTICLE_MAX_COUNT = 200;

/** Particle gravity in pixels per second squared */
export const PARTICLE_GRAVITY = 100;

// ---------------------------------------------------------------------------
// Colors
// ---------------------------------------------------------------------------

/** Background color */
export const BG_COLOR = '#0a0a0a';

/** Player ship color */
export const PLAYER_COLOR = '#00ff66';

/** Player ship color when invincible */
export const PLAYER_INVINCIBLE_COLOR = '#88ffbb';

/** Player bullet color */
export const PLAYER_BULLET_COLOR = '#00ff66';

/** Alien bullet color */
export const ALIEN_BULLET_COLOR = '#ff4444';

/** Shield block color */
export const SHIELD_COLOR = '#00cc44';

/** UFO color */
export const UFO_COLOR = '#ff0066';

/** UFO dome color */
export const UFO_DOME_COLOR = '#ff3388';

/** Large alien legs color (frame 0) */
export const ALIEN_LARGE_LEGS_COLOR_A = '#3399ff';

/** Large alien legs color (frame 1) */
export const ALIEN_LARGE_LEGS_COLOR_B = '#2266cc';

/** Text color for HUD and overlays */
export const TEXT_COLOR = '#00ff66';

/** Sub-text color (hints, secondary info) */
export const SUBTEXT_COLOR = '#447744';

/** Explosion color */
export const EXPLOSION_COLOR = '#ffffff';

/** HUD score color */
export const HUD_SCORE_COLOR = '#00ff66';

/** Overlay background opacity */
export const OVERLAY_BG_OPACITY = 0.7;

// ---------------------------------------------------------------------------
// Respawn / Level Complete
// ---------------------------------------------------------------------------

/** Duration of respawn invincibility in milliseconds */
export const RESPAWN_DURATION = 2000;

// ---------------------------------------------------------------------------
// Misc
// ---------------------------------------------------------------------------

/** LocalStorage key for high score */
export const HIGH_SCORE_KEY = 'space_invaders_high_score';

/** Animation blink interval in milliseconds */
export const BLINK_INTERVAL = 150;

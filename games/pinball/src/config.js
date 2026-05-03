/**
 * @fileoverview Game configuration constants for Pinball.
 * All magic numbers, tuning parameters, colors, and level data live here.
 */

// ---------------------------------------------------------------------------
// Canvas Dimensions
// ---------------------------------------------------------------------------

/** Width of the game canvas in pixels */
export const CANVAS_WIDTH = 400;

/** Height of the game canvas in pixels */
export const CANVAS_HEIGHT = 700;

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
};

// ---------------------------------------------------------------------------
// Physics
// ---------------------------------------------------------------------------

/** Gravitational acceleration in pixels per second squared */
export const GRAVITY = 400;

/** Coefficient of restitution for bounces (0 = inelastic, 1 = perfect elastic) */
export const RESTITUTION = 0.6;

/** Friction coefficient applied on wall contact */
export const FRICTION = 0.98;

/** Maximum ball speed in pixels per second */
export const MAX_BALL_SPEED = 1200;

/** Minimum ball speed threshold (below this ball is considered stopped) */
export const MIN_BALL_SPEED = 5;

// ---------------------------------------------------------------------------
// Ball
// ---------------------------------------------------------------------------

/** Ball radius in pixels */
export const BALL_RADIUS = 8;

/** Initial number of balls (lives) */
export const BALL_INITIAL_COUNT = 3;

/** Maximum number of simultaneous balls on the table */
export const MAX_SIMULTANEOUS_BALLS = 3;

/** Score threshold to trigger multi-ball */
export const MULTI_BALL_SCORE_THRESHOLD = 5000;

/** Ball trail length (number of previous positions to render) */
export const BALL_TRAIL_LENGTH = 8;

// ---------------------------------------------------------------------------
// Flipper
// ---------------------------------------------------------------------------

/** Flipper length in pixels */
export const FLIPPER_LENGTH = 70;

/** Flipper width (thickness) in pixels */
export const FLIPPER_WIDTH = 14;

/** Flipper pivot offset from canvas bottom in pixels */
export const FLIPPER_PIVOT_Y_OFFSET = 60;

/** Left flipper pivot X position in pixels */
export const FLIPPER_LEFT_PIVOT_X = 120;

/** Right flipper pivot X position in pixels */
export const FLIPPER_RIGHT_PIVOT_X = 280;

/** Flipper rest angle (radians, from horizontal, negative = drooping down) */
export const FLIPPER_REST_ANGLE = 0.45;

/** Flipper active angle (radians, from horizontal, positive = raised up) */
export const FLIPPER_ACTIVE_ANGLE = -0.45;

/** Maximum flipper angular velocity in radians per second */
export const FLIPPER_ANGULAR_VELOCITY = 12;

/** Flipper restitution (extra bounce) */
export const FLIPPER_RESTITUTION = 1.2;

// ---------------------------------------------------------------------------
// Plunger
// ---------------------------------------------------------------------------

/** Plunger lane X position (left edge) */
export const PLUNGER_LANE_X = 355;

/** Plunger lane width in pixels */
export const PLUNGER_LANE_WIDTH = 40;

/** Plunger starting Y position (top of plunger area) */
export const PLUNGER_START_Y = 200;

/** Maximum plunger charge time in seconds */
export const PLUNGER_MAX_CHARGE_TIME = 2.0;

/** Minimum launch speed in pixels per second */
export const PLUNGER_MIN_LAUNCH_SPEED = 300;

/** Maximum launch speed in pixels per second */
export const PLUNGER_MAX_LAUNCH_SPEED = 900;

/** Plunger visual width in pixels */
export const PLUNGER_VISUAL_WIDTH = 20;

/** Plunger visual height in pixels */
export const PLUNGER_VISUAL_HEIGHT = 40;

// ---------------------------------------------------------------------------
// Bumper (Circle)
// ---------------------------------------------------------------------------

/** Default bumper radius in pixels */
export const BUMPER_RADIUS = 22;

/** Default bumper score value */
export const BUMPER_SCORE = 100;

/** Speed boost applied to ball on bumper collision (pixels per second added) */
export const BUMPER_SPEED_BOOST = 200;

/** Bumper flash duration in milliseconds */
export const BUMPER_FLASH_DURATION = 200;

// ---------------------------------------------------------------------------
// Slingshot (Triangle)
// ---------------------------------------------------------------------------

/** Default slingshot score value */
export const SLINGSHOT_SCORE = 50;

/** Slingshot kick force in pixels per second */
export const SLINGSHOT_KICK_FORCE = 300;

/** Slingshot flash duration in milliseconds */
export const SLINGSHOT_FLASH_DURATION = 150;

// ---------------------------------------------------------------------------
// Wall (Rectangle)
// ---------------------------------------------------------------------------

/** Wall score (0 -- walls do not give score) */
export const WALL_SCORE = 0;

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

/** Combo timeout in seconds (time between hits to maintain combo) */
export const COMBO_TIMEOUT = 2.0;

/** Maximum combo multiplier */
export const MAX_COMBO_MULTIPLIER = 10;

/** Score threshold per level to advance */
export const LEVEL_SCORE_THRESHOLDS = [3000, 8000, 15000, 25000, 40000];

// ---------------------------------------------------------------------------
// Particles
// ---------------------------------------------------------------------------

/** Maximum number of particles on screen */
export const PARTICLE_MAX_COUNT = 200;

/** Collision spark particle count per collision */
export const PARTICLE_SPARK_COUNT = 8;

/** Score float particle lifetime in seconds */
export const PARTICLE_FLOAT_LIFE = 1.2;

/** Spark particle lifetime in seconds */
export const PARTICLE_SPARK_LIFE = 0.5;

/** Spark minimum speed in pixels per second */
export const PARTICLE_SPARK_MIN_SPEED = 50;

/** Spark maximum speed in pixels per second */
export const PARTICLE_SPARK_MAX_SPEED = 200;

/** Spark minimum size in pixels */
export const PARTICLE_SPARK_MIN_SIZE = 1;

/** Spark maximum size in pixels */
export const PARTICLE_SPARK_MAX_SIZE = 3;

/** Flipper spark particle count */
export const PARTICLE_FLIPPER_SPARK_COUNT = 4;

// ---------------------------------------------------------------------------
// Audio
// ---------------------------------------------------------------------------

/** Master volume (0 to 1) */
export const AUDIO_MASTER_VOLUME = 0.3;

/** Bumper hit frequency in Hz */
export const AUDIO_BUMPER_FREQ = 880;

/** Bumper hit duration in seconds */
export const AUDIO_BUMPER_DURATION = 0.08;

/** Slingshot hit frequency in Hz */
export const AUDIO_SLINGSHOT_FREQ = 440;

/** Slingshot hit duration in seconds */
export const AUDIO_SLINGSHOT_DURATION = 0.1;

/** Flipper frequency in Hz */
export const AUDIO_FLIPPER_FREQ = 220;

/** Flipper duration in seconds */
export const AUDIO_FLIPPER_DURATION = 0.05;

/** Plunger charge start frequency in Hz */
export const AUDIO_PLUNGER_START_FREQ = 150;

/** Plunger charge end frequency in Hz */
export const AUDIO_PLUNGER_END_FREQ = 600;

/** Plunger launch frequency in Hz */
export const AUDIO_PLUNGER_LAUNCH_FREQ = 440;

/** Plunger launch duration in seconds */
export const AUDIO_PLUNGER_LAUNCH_DURATION = 0.15;

/** Drain sound start frequency in Hz */
export const AUDIO_DRAIN_START_FREQ = 440;

/** Drain sound end frequency in Hz */
export const AUDIO_DRAIN_END_FREQ = 80;

/** Drain sound duration in seconds */
export const AUDIO_DRAIN_DURATION = 0.5;

/** Milestone sound frequencies (sequence) */
export const AUDIO_MILESTONE_FREQS = [523, 659, 784, 1047];

/** Milestone note duration in seconds */
export const AUDIO_MILESTONE_NOTE_DURATION = 0.12;

// ---------------------------------------------------------------------------
// Colors - Neon Theme
// ---------------------------------------------------------------------------

/** Background color */
export const BG_COLOR = '#0a0a0f';

/** Ball color */
export const BALL_COLOR = '#ffffff';

/** Ball glow color */
export const BALL_GLOW_COLOR = '#cc88ff';

/** Left flipper color */
export const FLIPPER_LEFT_COLOR = '#00ff88';

/** Right flipper color */
export const FLIPPER_RIGHT_COLOR = '#00ff88';

/** Plunger color */
export const PLUNGER_COLOR = '#ff4444';

/** Plunger charge color */
export const PLUNGER_CHARGE_COLOR = '#ff8844';

/** Bumper default color */
export const BUMPER_COLOR = '#ff44ff';

/** Bumper hit color (flash) */
export const BUMPER_HIT_COLOR = '#ffaaff';

/** Slingshot default color */
export const SLINGSHOT_COLOR = '#44ffff';

/** Slingshot hit color (flash) */
export const SLINGSHOT_HIT_COLOR = '#aaffff';

/** Wall color */
export const WALL_COLOR = '#6644aa';

/** Particle spark color */
export const PARTICLE_SPARK_COLOR = '#ffff44';

/** Score float text color */
export const SCORE_FLOAT_COLOR = '#ff8844';

/** Combo text color */
export const COMBO_TEXT_COLOR = '#ff44ff';

/** HUD score color */
export const HUD_SCORE_COLOR = '#ff44ff';

/** Text color for overlays */
export const TEXT_COLOR = '#ff44ff';

/** Sub-text color (hints, secondary info) */
export const SUBTEXT_COLOR = '#774477';

/** Overlay background opacity */
export const OVERLAY_BG_OPACITY = 0.75;

/** Glow intensity for neon elements (shadowBlur value) */
export const NEON_GLOW_INTENSITY = 15;

/** Large glow intensity for bumper flash */
export const NEON_GLOW_LARGE = 25;

// ---------------------------------------------------------------------------
// Level Layouts
// ---------------------------------------------------------------------------

/**
 * Level definitions. Each level has a unique arrangement of bumpers and slingshots.
 * Coordinates are in canvas pixels. The plunger lane is always on the right side.
 */
export const LEVELS = [
  {
    name: 'Classic',
    bumpers: [
      { x: 150, y: 180, radius: BUMPER_RADIUS, score: BUMPER_SCORE },
      { x: 250, y: 180, radius: BUMPER_RADIUS, score: BUMPER_SCORE },
      { x: 200, y: 120, radius: BUMPER_RADIUS, score: BUMPER_SCORE },
    ],
    slingshots: [
      {
        vertices: [
          { x: 50, y: 350 },
          { x: 100, y: 300 },
          { x: 100, y: 400 },
        ],
        score: SLINGSHOT_SCORE,
      },
      {
        vertices: [
          { x: 310, y: 350 },
          { x: 260, y: 300 },
          { x: 260, y: 400 },
        ],
        score: SLINGSHOT_SCORE,
      },
    ],
    walls: [
      { x: 0, y: 0, width: PLUNGER_LANE_X, height: 8 },          // top wall
      { x: 0, y: 0, width: 8, height: CANVAS_HEIGHT },             // left wall
      { x: 0, y: CANVAS_HEIGHT - 8, width: FLIPPER_LEFT_PIVOT_X - 20, height: 8 }, // bottom-left
      { x: FLIPPER_RIGHT_PIVOT_X + 20, y: CANVAS_HEIGHT - 8, width: PLUNGER_LANE_X - FLIPPER_RIGHT_PIVOT_X - 20, height: 8 }, // bottom-right
      { x: PLUNGER_LANE_X + PLUNGER_LANE_WIDTH - 4, y: 0, width: 4, height: PLUNGER_START_Y }, // plunger lane right top wall
      { x: PLUNGER_LANE_X - 4, y: 0, width: 4, height: PLUNGER_START_Y }, // plunger lane left top wall
      // Guide walls above flippers
      { x: 30, y: FLIPPER_PIVOT_Y_OFFSET + 50, width: 60, height: 8 }, // left guide
      { x: 270, y: FLIPPER_PIVOT_Y_OFFSET + 50, width: 60, height: 8 }, // right guide
    ],
    targetScore: LEVEL_SCORE_THRESHOLDS[0],
  },
  {
    name: 'Diamond',
    bumpers: [
      { x: 200, y: 140, radius: BUMPER_RADIUS, score: BUMPER_SCORE },
      { x: 140, y: 220, radius: BUMPER_RADIUS, score: BUMPER_SCORE },
      { x: 260, y: 220, radius: BUMPER_RADIUS, score: BUMPER_SCORE },
      { x: 200, y: 300, radius: BUMPER_RADIUS, score: BUMPER_SCORE },
      { x: 200, y: 200, radius: BUMPER_RADIUS - 4, score: BUMPER_SCORE * 2 }, // center bonus
    ],
    slingshots: [
      {
        vertices: [
          { x: 40, y: 320 },
          { x: 90, y: 260 },
          { x: 90, y: 380 },
        ],
        score: SLINGSHOT_SCORE,
      },
      {
        vertices: [
          { x: 320, y: 320 },
          { x: 270, y: 260 },
          { x: 270, y: 380 },
        ],
        score: SLINGSHOT_SCORE,
      },
    ],
    walls: [
      { x: 0, y: 0, width: PLUNGER_LANE_X, height: 8 },
      { x: 0, y: 0, width: 8, height: CANVAS_HEIGHT },
      { x: 0, y: CANVAS_HEIGHT - 8, width: FLIPPER_LEFT_PIVOT_X - 20, height: 8 },
      { x: FLIPPER_RIGHT_PIVOT_X + 20, y: CANVAS_HEIGHT - 8, width: PLUNGER_LANE_X - FLIPPER_RIGHT_PIVOT_X - 20, height: 8 },
      { x: PLUNGER_LANE_X + PLUNGER_LANE_WIDTH - 4, y: 0, width: 4, height: PLUNGER_START_Y },
      { x: PLUNGER_LANE_X - 4, y: 0, width: 4, height: PLUNGER_START_Y },
      { x: 30, y: FLIPPER_PIVOT_Y_OFFSET + 50, width: 60, height: 8 },
      { x: 270, y: FLIPPER_PIVOT_Y_OFFSET + 50, width: 60, height: 8 },
    ],
    targetScore: LEVEL_SCORE_THRESHOLDS[1],
  },
  {
    name: 'Fortress',
    bumpers: [
      { x: 120, y: 150, radius: BUMPER_RADIUS - 2, score: BUMPER_SCORE },
      { x: 200, y: 130, radius: BUMPER_RADIUS + 4, score: BUMPER_SCORE },
      { x: 280, y: 150, radius: BUMPER_RADIUS - 2, score: BUMPER_SCORE },
      { x: 160, y: 260, radius: BUMPER_RADIUS, score: BUMPER_SCORE },
      { x: 240, y: 260, radius: BUMPER_RADIUS, score: BUMPER_SCORE },
      { x: 200, y: 340, radius: BUMPER_RADIUS - 4, score: BUMPER_SCORE * 2 },
    ],
    slingshots: [
      {
        vertices: [
          { x: 35, y: 280 },
          { x: 80, y: 230 },
          { x: 80, y: 340 },
        ],
        score: SLINGSHOT_SCORE,
      },
      {
        vertices: [
          { x: 325, y: 280 },
          { x: 280, y: 230 },
          { x: 280, y: 340 },
        ],
        score: SLINGSHOT_SCORE,
      },
      {
        vertices: [
          { x: 100, y: 420 },
          { x: 140, y: 380 },
          { x: 60, y: 380 },
        ],
        score: SLINGSHOT_SCORE,
      },
      {
        vertices: [
          { x: 260, y: 420 },
          { x: 300, y: 380 },
          { x: 220, y: 380 },
        ],
        score: SLINGSHOT_SCORE,
      },
    ],
    walls: [
      { x: 0, y: 0, width: PLUNGER_LANE_X, height: 8 },
      { x: 0, y: 0, width: 8, height: CANVAS_HEIGHT },
      { x: 0, y: CANVAS_HEIGHT - 8, width: FLIPPER_LEFT_PIVOT_X - 20, height: 8 },
      { x: FLIPPER_RIGHT_PIVOT_X + 20, y: CANVAS_HEIGHT - 8, width: PLUNGER_LANE_X - FLIPPER_RIGHT_PIVOT_X - 20, height: 8 },
      { x: PLUNGER_LANE_X + PLUNGER_LANE_WIDTH - 4, y: 0, width: 4, height: PLUNGER_START_Y },
      { x: PLUNGER_LANE_X - 4, y: 0, width: 4, height: PLUNGER_START_Y },
      { x: 30, y: FLIPPER_PIVOT_Y_OFFSET + 50, width: 60, height: 8 },
      { x: 270, y: FLIPPER_PIVOT_Y_OFFSET + 50, width: 60, height: 8 },
    ],
    targetScore: LEVEL_SCORE_THRESHOLDS[2],
  },
];

// ---------------------------------------------------------------------------
// Misc
// ---------------------------------------------------------------------------

/** LocalStorage key for high score */
export const HIGH_SCORE_KEY = 'pinball_high_score';

/** Animation blink interval in milliseconds */
export const BLINK_INTERVAL = 500;

/** Level complete display duration in milliseconds */
export const LEVEL_COMPLETE_DURATION = 2000;

/** Drain detection Y threshold (below canvas height = drain) */
export const DRAIN_Y = CANVAS_HEIGHT + BALL_RADIUS * 2;

// ---------------------------------------------------------------------------
// Game Logic
// ---------------------------------------------------------------------------

/** Level transition duration in milliseconds */
export const LEVEL_TRANSITION_DURATION = 2000;

/** Vertical offset for score float particles relative to collision point */
export const SCORE_FLOAT_Y_OFFSET = -20;

/** Vertical offset for combo float particles relative to collision point */
export const COMBO_FLOAT_Y_OFFSET = -40;

/** Drain recovery restitution (coefficient for ball re-entering play) */
export const DRAIN_RESTITUTION = 0.5;

/** Collision cooldown duration in seconds to prevent velocity accumulation */
export const COLLISION_COOLDOWN = 0.05;

// ---------------------------------------------------------------------------
// Renderer
// ---------------------------------------------------------------------------

/** Renderer namespace: colors, fonts, and pixel constants */
export const RENDERER = {
  // Grid
  GRID_COLOR: 'rgba(100, 50, 150, 0.05)',
  GRID_SPACING: 40,
  GRID_LINE_WIDTH: 1,

  // Bumper inner highlight
  BUMPER_FLASH_HIGHLIGHT: 'rgba(255,255,255,0.4)',
  BUMPER_NORMAL_HIGHLIGHT: 'rgba(255,255,255,0.1)',
  BUMPER_HIGHLIGHT_OFFSET_RATIO: 0.2,
  BUMPER_HIGHLIGHT_RADIUS_RATIO: 0.4,

  // Slingshot
  SLINGSHOT_FILL_ALPHA: 0.3,
  SLINGSHOT_STROKE_WIDTH: 2,

  // Ball
  BALL_TRAIL_COLOR_R: 204,
  BALL_TRAIL_COLOR_G: 136,
  BALL_TRAIL_COLOR_B: 255,
  BALL_TRAIL_MAX_ALPHA: 0.3,
  BALL_HIGHLIGHT_COLOR: 'rgba(255, 255, 255, 0.5)',
  BALL_HIGHLIGHT_OFFSET_RATIO: 0.25,
  BALL_HIGHLIGHT_RADIUS_RATIO: 0.3,

  // Plunger
  PLUNGER_LANE_BG_COLOR: 'rgba(50, 20, 60, 0.3)',
  PLUNGER_Y_OFFSET: 20,
  PLUNGER_BASE_HEIGHT: 30,
  PLUNGER_CHARGE_HEIGHT: 20,
  PLUNGER_HALF_WIDTH: 10,
  CHARGE_BAR_HEIGHT: 60,
  CHARGE_BAR_WIDTH: 6,
  CHARGE_BAR_X_OFFSET: 15,
  CHARGE_BAR_BG_COLOR: 'rgba(100, 50, 50, 0.5)',

  // Particle
  SPARK_GLOW_BLUR: 5,
  FLOAT_GLOW_BLUR: 8,

  // Overlay
  OVERLAY_BG_COLOR_R: 10,
  OVERLAY_BG_COLOR_G: 10,
  OVERLAY_BG_COLOR_B: 15,
  OVERLAY_CENTER_Y_OFFSET_TITLE: -30,
  OVERLAY_CENTER_Y_OFFSET_SUBTITLE: 10,
  OVERLAY_CENTER_Y_OFFSET_HINT: 40,

  // Fonts
  FONT_TITLE: 'bold 36px Courier New',
  FONT_SUBTITLE: '16px Courier New',
  FONT_HINT: '12px Courier New',
  FONT_HUD_COMBO: 'bold 16px Courier New',
  FONT_FLOAT: 'bold 14px Courier New',
  FONT_COMBO: 'bold 18px Courier New',

  // Glow blur values
  OVERLAY_TITLE_GLOW: 20,
  OVERLAY_SUBTITLE_GLOW: 10,
  OVERLAY_HINT_GLOW: 5,
  HUD_COMBO_GLOW: 10,
};

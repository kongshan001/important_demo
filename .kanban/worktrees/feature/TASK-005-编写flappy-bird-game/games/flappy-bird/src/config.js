/**
 * Flappy Bird Game Configuration
 * All game constants and tuning parameters are centralized here.
 */

// Canvas dimensions (logical coordinate system)
export const CANVAS_WIDTH = 400;
export const CANVAS_HEIGHT = 600;

// Bird parameters
export const BIRD_X = 80;
export const BIRD_WIDTH = 34;
export const BIRD_HEIGHT = 24;
export const BIRD_COLOR = '#FFD700';
export const BIRD_OUTLINE_COLOR = '#E8A800';
export const BIRD_EYE_COLOR = '#FFFFFF';
export const BIRD_PUPIL_COLOR = '#000000';
export const BIRD_BEAK_COLOR = '#FF6B35';

// Physics parameters
export const GRAVITY = 1200;          // pixels per second^2
export const JUMP_FORCE = -350;       // pixels per second (negative = upward)
export const MAX_FALL_SPEED = 600;    // pixels per second
export const BIRD_ROTATION_SPEED = 3; // radians per second for smooth rotation

// Pipe parameters
export const PIPE_WIDTH = 52;
export const PIPE_GAP = 140;          // vertical gap between top and bottom pipes
export const PIPE_MIN_GAP = 100;      // minimum gap (difficulty scaling lower bound)
export const PIPE_SPACING = 220;      // horizontal distance between pipe pairs
export const PIPE_SPEED = 150;        // pixels per second (base scroll speed)
export const PIPE_MIN_Y = 80;         // minimum gap center Y (from top)
export const PIPE_MAX_Y_OFFSET = 100; // gap center maximum offset from canvas center
export const PIPE_COLOR_TOP = '#2ECC40';
export const PIPE_COLOR_BOTTOM = '#27AE60';
export const PIPE_OUTLINE_COLOR = '#1B7A2E';
export const PIPE_CAP_HEIGHT = 26;
export const PIPE_CAP_OVERHANG = 4;

// Ground parameters
export const GROUND_HEIGHT = 60;
export const GROUND_COLOR = '#8B5E3C';
export const GROUND_STRIPE_COLOR = '#6B3E1C';
export const GROUND_TOP_COLOR = '#4CAF50';
export const GROUND_SCROLL_SPEED = PIPE_SPEED; // same as pipe speed

// Background parameters
export const BG_COLOR_TOP = '#0a0a2e';
export const BG_COLOR_BOTTOM = '#1a1a4e';
export const STAR_COUNT = 60;
export const STAR_COLOR = 'rgba(255, 255, 255, 0.8)';
export const MOON_COLOR = '#F5F5DC';
export const MOON_X = 320;
export const MOON_Y = 80;
export const MOON_RADIUS = 25;
export const CLOUD_COLOR = 'rgba(180, 180, 220, 0.08)';
export const CITYSCAPE_COLOR = '#0d0d2a';
export const CITYSCAPE_PARALLAX_SPEED = 0.2;
export const CLOUD_PARALLAX_SPEED = 0.4;

// Particle parameters
export const PARTICLE_MAX_COUNT = 50;
export const DEATH_PARTICLE_COUNT = 25;
export const CELEBRATION_PARTICLE_COUNT = 10;
export const PARTICLE_MIN_LIFETIME = 0.3;
export const PARTICLE_MAX_LIFETIME = 1.2;
export const PARTICLE_MIN_SPEED = 50;
export const PARTICLE_MAX_SPEED = 250;

// Score display
export const SCORE_FONT = '48px "Courier New", monospace';
export const SCORE_COLOR = '#FFFFFF';
export const SCORE_SHADOW_COLOR = 'rgba(0, 0, 0, 0.5)';
export const HINT_FONT = '20px "Courier New", monospace';
export const HINT_COLOR = 'rgba(255, 255, 255, 0.8)';
export const GAME_OVER_FONT = '36px "Courier New", monospace';
export const GAME_OVER_COLOR = '#FF4444';
export const GAME_OVER_SCORE_FONT = '24px "Courier New", monospace';
export const GAME_OVER_SCORE_COLOR = '#FFFFFF';
export const RESTART_HINT_FONT = '18px "Courier New", monospace';
export const RESTART_HINT_COLOR = 'rgba(255, 255, 255, 0.7)';

// Game states
export const STATE_WAITING = 'WAITING';
export const STATE_PLAYING = 'PLAYING';
export const STATE_GAME_OVER = 'GAME_OVER';

// localStorage key for high score
export const HIGH_SCORE_KEY = 'flappyBirdHighScore';

// Difficulty scaling parameters
export const DIFFICULTY_SPEED_INCREMENT = 8;   // additional pixels/sec per score point
export const DIFFICULTY_MAX_SPEED = 350;        // maximum pipe scroll speed
export const DIFFICULTY_GAP_DECREMENT = 2;      // gap reduction per score point
export const DIFFICULTY_START_SCORE = 5;         // difficulty starts scaling at this score

// Waiting state bobbing
export const BOB_AMPLITUDE = 12;
export const BOB_FREQUENCY = 3; // oscillations per second

/**
 * Calculate pipe scroll speed based on current score.
 * Speed increases gradually after DIFFICULTY_START_SCORE.
 * @param {number} score - Current player score
 * @returns {number} Scroll speed in pixels per second
 */
export function getScrollSpeed(score) {
  if (score < DIFFICULTY_START_SCORE) {
    return PIPE_SPEED;
  }
  const extra = (score - DIFFICULTY_START_SCORE) * DIFFICULTY_SPEED_INCREMENT;
  return Math.min(PIPE_SPEED + extra, DIFFICULTY_MAX_SPEED);
}

/**
 * Calculate pipe gap size based on current score.
 * Gap shrinks gradually after DIFFICULTY_START_SCORE.
 * @param {number} score - Current player score
 * @returns {number} Gap size in pixels
 */
export function getGapSize(score) {
  if (score < DIFFICULTY_START_SCORE) {
    return PIPE_GAP;
  }
  const reduction = (score - DIFFICULTY_START_SCORE) * DIFFICULTY_GAP_DECREMENT;
  return Math.max(PIPE_GAP - reduction, PIPE_MIN_GAP);
}

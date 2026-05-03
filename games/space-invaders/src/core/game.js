/**
 * @fileoverview Main game controller.
 * createGame() factory function that coordinates all subsystems.
 */

import { GameState, CANVAS_HEIGHT, PLAYER_BOTTOM_OFFSET, PLAYER_LIVES, INVINCIBLE_DURATION, LEVEL_COMPLETE_DURATION, HIGH_SCORE_KEY, RESPAWN_DURATION } from '../config.js';
import { createStateMachine } from '../state.js';
import { createParticleSystem } from './particle.js';
import { createInitialState, movePlayer, playerShoot, updateBullets, alienShoot, updateFormation, updateUFO, processCollisions } from './gameState.js';
import { countAliveAliens } from './formation.js';

/**
 * Create a new Space Invaders game instance.
 * @param {object} [options]
 * @param {object} [options.stateMachine] - External state machine
 * @param {object} [options.particleSystem] - External particle system
 * @returns {object} Game API
 */
export function createGame(options = {}) {
  const stateMachine = options.stateMachine || createStateMachine();
  const particleSystem = options.particleSystem || createParticleSystem();

  let state = createInitialState(1);

  /**
   * Start a new game from READY state.
   */
  function start() {
    state = createInitialState(1);
    particleSystem.clear();
    // Reset to READY first, then transition to PLAYING
    // (handles GAME_OVER case where we need READY -> PLAYING)
    stateMachine.reset();
    stateMachine.transition(GameState.PLAYING);
  }

  /**
   * Start a specific level.
   * @param {number} level
   */
  function startLevel(level) {
    const newState = createInitialState(level);
    newState.score = state.score;
    newState.highScore = state.highScore;
    newState.lives = state.lives;
    state = newState;
    particleSystem.clear();
    stateMachine.transition(GameState.PLAYING);
  }

  /**
   * Toggle pause.
   */
  function togglePause() {
    if (stateMachine.isPlaying()) {
      stateMachine.transition(GameState.PAUSED);
    } else if (stateMachine.isPaused()) {
      stateMachine.transition(GameState.PLAYING);
    }
  }

  /**
   * Handle player movement input.
   * @param {number} direction - -1 or 1
   * @param {number} dt - Delta time in ms
   */
  function handleMove(direction, dt) {
    if (!stateMachine.isPlaying()) return;
    state = movePlayer(state, direction, dt);
  }

  /**
   * Handle player shooting.
   */
  function handleShoot() {
    if (!stateMachine.isPlaying()) return;
    state = playerShoot(state);
  }

  /**
   * Main update tick.
   * @param {number} dt - Delta time in milliseconds
   */
  function update(dt) {
    if (!stateMachine.isPlaying() && !stateMachine.isRespawning() && !stateMachine.isLevelComplete()) {
      return;
    }

    // Timers
    if (state.shootTimer > 0) {
      state = { ...state, shootTimer: Math.max(0, state.shootTimer - dt) };
    }
    if (state.invincibleTimer > 0) {
      state = { ...state, invincibleTimer: Math.max(0, state.invincibleTimer - dt) };
    }

    // Level complete timer
    if (stateMachine.isLevelComplete()) {
      state = { ...state, levelCompleteTimer: state.levelCompleteTimer + dt };
      if (state.levelCompleteTimer >= LEVEL_COMPLETE_DURATION) {
        startLevel(state.level + 1);
      }
      particleSystem.update(dt / 1000);
      return;
    }

    // Respawn timer
    if (stateMachine.isRespawning()) {
      state = { ...state, invincibleTimer: state.invincibleTimer - dt };
      if (state.invincibleTimer <= 0) {
        stateMachine.transition(GameState.PLAYING);
      }
      particleSystem.update(dt / 1000);
      return;
    }

    // Update formation
    state = updateFormation(state, dt);

    // Update bullets
    state = updateBullets(state, dt);

    // Alien shooting
    state = alienShoot(state, dt);

    // UFO
    state = updateUFO(state, dt);

    // Collisions
    const result = processCollisions(state, particleSystem);
    state = result.state;

    // Handle events from collisions
    for (const event of result.events) {
      if (event === 'player_hit') {
        if (state.lives <= 0) {
          // Game over
          saveHighScore(state.highScore);
          stateMachine.transition(GameState.GAME_OVER);
        } else {
          // Respawn
          state = { ...state, invincibleTimer: INVINCIBLE_DURATION };
          stateMachine.transition(GameState.RESPAWNING);
        }
      }
      if (event === 'aliens_reached_bottom') {
        saveHighScore(state.highScore);
        stateMachine.transition(GameState.GAME_OVER);
      }
    }

    // Check level complete
    if (countAliveAliens(state.formation) === 0 && stateMachine.isPlaying()) {
      state = { ...state, levelCompleteTimer: 0 };
      stateMachine.transition(GameState.LEVEL_COMPLETE);
    }

    // Update particles
    particleSystem.update(dt / 1000);
  }

  /**
   * Save high score to localStorage.
   * @param {number} score
   */
  function saveHighScore(score) {
    try {
      if (typeof localStorage !== 'undefined') {
        const current = parseInt(localStorage.getItem(HIGH_SCORE_KEY), 10) || 0;
        if (score > current) {
          localStorage.setItem(HIGH_SCORE_KEY, String(score));
        }
      }
    } catch (e) { /* noop */ }
  }

  /**
   * Get a snapshot of the game state for rendering.
   * @returns {object}
   */
  function getSnapshot() {
    return {
      state: stateMachine.getState(),
      player: state.player,
      formation: state.formation,
      formationOffsetX: state.formationOffsetX,
      shields: state.shields,
      playerBullets: state.playerBullets,
      alienBullets: state.alienBullets,
      ufo: state.ufo,
      score: state.score,
      highScore: state.highScore,
      lives: state.lives,
      level: state.level,
      invincibleTimer: state.invincibleTimer,
      animFrame: state.formation.animFrame,
    };
  }

  /**
   * Process a generic input action.
   * @param {string} action - Action name
   * @param {number} [dt=0] - Delta time
   */
  function processAction(action, dt = 0) {
    switch (action) {
      case 'START':
        if (stateMachine.isReady() || stateMachine.isGameOver()) {
          start();
        }
        break;
      case 'PAUSE':
        togglePause();
        break;
    }
  }

  return {
    start,
    startLevel,
    togglePause,
    handleMove,
    handleShoot,
    update,
    getSnapshot,
    processAction,
    get stateMachine() { return stateMachine; },
    get particleSystem() { return particleSystem; },
  };
}

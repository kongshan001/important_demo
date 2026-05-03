import { GAME_STATE, ACTION, LEVELS, RULE } from '../config.js';
import { generateGrid, ensureSolvable } from './grid.js';
import { hasValidMove } from './pathfinder.js';
import { createInitialState, selectTile, updateCombo, updateTimer, checkLevelComplete, checkAndAutoShuffle, useHint, shuffleRemaining, clearAnimations, getSnapshot } from './gameState.js';
import { createParticleSystem } from './particle.js';
import { createStateMachine } from '../state.js';

/**
 * Create the game controller.
 * @returns {object} game API
 */
export function createGame() {
  const fsm = createStateMachine(GAME_STATE.READY);
  let state = null;
  let particles = createParticleSystem();
  let animTimer = 0; // timer for match animation

  /**
   * Start a new level.
   * @param {number} [levelNum] - level number (1-based), defaults to 1
   */
  function startLevel(levelNum) {
    const lvlIdx = Math.min(levelNum - 1, LEVELS.length - 1);
    const config = { ...LEVELS[lvlIdx], level: levelNum };
    const grid = generateGrid(config.rows, config.cols, config.patternCount);
    const solvableGrid = ensureSolvable(grid, hasValidMove);
    state = createInitialState(config, solvableGrid);
    particles.clear();
    animTimer = 0;
    fsm.reset(GAME_STATE.PLAYING);
  }

  /**
   * Start a new game from level 1.
   */
  function startGame() {
    startLevel(1);
  }

  /**
   * Main update loop, called every frame.
   * @param {number} dt - delta time in milliseconds
   */
  function update(dt) {
    if (!state) return;

    const currentState = fsm.getState();

    if (currentState === GAME_STATE.PLAYING) {
      // Update timer
      state = updateTimer(state, dt);

      // Check if game over from timer
      if (state.gameState === GAME_STATE.GAME_OVER) {
        fsm.transition(GAME_STATE.GAME_OVER);
        return;
      }

      // Update combo
      state = updateCombo(state, dt);

      // Update match animation timer
      if (state.matchedPath) {
        animTimer += dt;
        if (animTimer >= 500) { // animation display time
          state = clearAnimations(state);
          animTimer = 0;

          // Check level complete after animation
          state = checkLevelComplete(state);
          if (state.gameState === GAME_STATE.LEVEL_COMPLETE) {
            fsm.transition(GAME_STATE.LEVEL_COMPLETE);
            return;
          }

          // Check if we need auto-shuffle
          state = checkAndAutoShuffle(state);
        }
      }
    }

    // Update particles regardless of state
    particles.update(dt / 1000);
  }

  /**
   * Handle a tile click at the given grid coordinates.
   * @param {number} row
   * @param {number} col
   */
  function handleClick(row, col) {
    if (!state) return;
    if (fsm.getState() !== GAME_STATE.PLAYING) return;
    if (state.matchedPath) return; // ignore clicks during animation

    state = selectTile(state, row, col);
  }

  /**
   * Process an input action.
   * @param {string} action - one of ACTION constants
   */
  function processAction(action) {
    switch (action) {
      case ACTION.START: {
        const current = fsm.getState();
        if (current === GAME_STATE.READY || current === GAME_STATE.GAME_OVER) {
          startGame();
        } else if (current === GAME_STATE.LEVEL_COMPLETE && state) {
          startLevel(state.level + 1);
        }
        break;
      }
      case ACTION.PAUSE: {
        if (fsm.getState() === GAME_STATE.PLAYING) {
          fsm.transition(GAME_STATE.PAUSED);
        } else if (fsm.getState() === GAME_STATE.PAUSED) {
          fsm.transition(GAME_STATE.PLAYING);
        }
        break;
      }
      case ACTION.RESET: {
        fsm.reset(GAME_STATE.READY);
        state = null;
        particles.clear();
        break;
      }
      case ACTION.HINT: {
        if (state && fsm.getState() === GAME_STATE.PLAYING) {
          state = useHint(state);
        }
        break;
      }
      case ACTION.SHUFFLE: {
        if (state && fsm.getState() === GAME_STATE.PLAYING) {
          state = shuffleRemaining(state);
        }
        break;
      }
    }
  }

  /**
   * Get a renderable snapshot of the current state.
   * @returns {object|null}
   */
  function getGameSnapshot() {
    return state ? getSnapshot(state) : null;
  }

  /**
   * Get the current FSM state.
   * @returns {string}
   */
  function getGameState() {
    return fsm.getState();
  }

  /**
   * Get the particle system.
   * @returns {object}
   */
  function getParticleSystem() {
    return particles;
  }

  /**
   * Get the FSM for external listeners.
   * @returns {object}
   */
  function getFSM() {
    return fsm;
  }

  return {
    startGame,
    startLevel,
    update,
    handleClick,
    processAction,
    getGameSnapshot,
    getGameState,
    getParticleSystem,
    getFSM,
  };
}

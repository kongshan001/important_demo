/**
 * @fileoverview Main game controller for Pac-Man.
 * Factory function that orchestrates all subsystems: state machine,
 * maze parsing, ghost AI, collision detection, particles, scoring.
 * getSnapshot() returns all data needed by the renderer.
 *
 * State mutation pattern: game.js uses an immutable reassignment pattern.
 * The local `state` variable is reassigned with new objects via spread
 * syntax ({ ...state, ... }) rather than mutating existing properties.
 * All state updates -- pacman direction, ghost modes, timers, collisions --
 * create new state objects. This ensures getSnapshot() always returns
 * a consistent view of state at a single point in time.
 */

import {
  DIRECTION,
  ACTION,
  GAME_STATE,
  GHOST_MODE,
  GHOST_HOUSE,
  ANIM,
  RENDER,
  SCORE,
  LIVES,
  LEVEL,
} from '../config.js';
import { parseMaze, getLevelMap, isWall } from './maze.js';
import {
  createInitialState,
  movePacman,
  collectDot,
  collectPowerPellet,
  checkGhostCollision,
  pacmanDeath,
  resetPositions,
  eatGhost,
  isLevelComplete,
  isGameOver,
  getValidDirections,
} from './gameState.js';
import {
  getGhostTarget,
  moveGhost,
  getRandomDirection,
  bfsNextDirection,
} from './ghostAI.js';
import { createParticleSystem } from './particle.js';

/**
 * Create a Pac-Man game instance.
 *
 * @returns {{ start, processAction, update, getSnapshot,
 *             getParticles, getMaze, getPixelSize }}
 */
export function createGame() {
  let level = 1;
  let mazeData = null;
  let maze = null;
  let state = null;
  let particles = createParticleSystem();

  // Timing accumulators
  let pacmanMoveAccum = 0;
  let ghostMoveAccum = 0;
  let dyingAccum = 0;
  let readyAccum = 0;
  let levelCompleteAccum = 0;
  let modeTimerAccum = 0;
  let ghostLeaveAccum = 0;

  let gameStateMachine = null;
  let readyTimerDone = false;
  let dyingTimerDone = false;
  let levelCompleteTimerDone = false;

  /**
   * Initialize the game with a state machine.
   * @param {{ getState, transition, reset, isReady, isPlaying, isDying,
   *           isPaused, isGameOver, isLevelComplete, onStateChange }} sm
   */
  function setStateMachine(sm) {
    gameStateMachine = sm;
  }

  /**
   * Start or restart a level.
   * @param {number} [lvl] - Level number (1-based). Defaults to current.
   */
  function start(lvl) {
    if (lvl !== undefined) {
      level = lvl;
    }
    mazeData = getLevelMap(level);
    maze = parseMaze(mazeData);
    state = createInitialState(maze, level);

    pacmanMoveAccum = 0;
    ghostMoveAccum = 0;
    dyingAccum = 0;
    readyAccum = 0;
    levelCompleteAccum = 0;
    modeTimerAccum = 0;
    ghostLeaveAccum = 0;
    readyTimerDone = false;
    dyingTimerDone = false;
    levelCompleteTimerDone = false;

    particles.clear();
  }

  /**
   * Get the Pac-Man move interval for current level.
   * @returns {number} Interval in ms.
   */
  function getPacmanInterval() {
    const reduction = (level - 1) * LEVEL.SPEED_INCREASE_PER_LEVEL * ANIM.PACMAN_MOVE_INTERVAL;
    return Math.max(ANIM.PACMAN_MOVE_INTERVAL * 0.5, ANIM.PACMAN_MOVE_INTERVAL - reduction);
  }

  /**
   * Get the ghost move interval for current level.
   * @param {string} mode - Ghost mode.
   * @returns {number} Interval in ms.
   */
  function getGhostInterval(mode) {
    const base = mode === GHOST_MODE.FRIGHTENED
      ? ANIM.GHOST_FRIGHTENED_INTERVAL
      : mode === GHOST_MODE.EATEN
        ? ANIM.GHOST_EATEN_INTERVAL
        : ANIM.GHOST_MOVE_INTERVAL;
    const reduction = (level - 1) * LEVEL.GHOST_SPEED_INCREASE_PER_LEVEL * base;
    return Math.max(base * 0.5, base - reduction);
  }

  /**
   * Process an input action.
   * Creates a new state with updated nextDir using immutable spread pattern.
   * @param {string} action - Action type from ACTION constants.
   */
  function processAction(action) {
    if (!gameStateMachine) return;

    switch (action) {
      case ACTION.MOVE_UP:
        if (state) state = { ...state, pacman: { ...state.pacman, nextDir: DIRECTION.UP } };
        break;
      case ACTION.MOVE_DOWN:
        if (state) state = { ...state, pacman: { ...state.pacman, nextDir: DIRECTION.DOWN } };
        break;
      case ACTION.MOVE_LEFT:
        if (state) state = { ...state, pacman: { ...state.pacman, nextDir: DIRECTION.LEFT } };
        break;
      case ACTION.MOVE_RIGHT:
        if (state) state = { ...state, pacman: { ...state.pacman, nextDir: DIRECTION.RIGHT } };
        break;
      case ACTION.CONFIRM:
        if (gameStateMachine.isReady() || gameStateMachine.isGameOver()) {
          if (gameStateMachine.isGameOver()) {
            start(1);
          }
          gameStateMachine.transition(GAME_STATE.PLAYING);
        } else if (gameStateMachine.isLevelComplete()) {
          start(level + 1);
          gameStateMachine.transition(GAME_STATE.READY);
        }
        break;
      case ACTION.PAUSE:
        if (gameStateMachine.isPlaying()) {
          gameStateMachine.transition(GAME_STATE.PAUSED);
        } else if (gameStateMachine.isPaused()) {
          gameStateMachine.transition(GAME_STATE.PLAYING);
        }
        break;
      case ACTION.RESET:
        start(level);
        gameStateMachine.reset();
        break;
      default:
        break;
    }
  }

  /**
   * Update game state by delta time.
   * Uses immutable pattern: state is reassigned with new objects from pure functions.
   * @param {number} dt - Delta time in ms.
   */
  function update(dt) {
    if (!gameStateMachine || !state) return;
    particles.update(dt);

    if (gameStateMachine.isReady()) {
      updateReady(dt);
      return;
    }

    if (gameStateMachine.isDying()) {
      updateDying(dt);
      return;
    }

    if (gameStateMachine.isLevelComplete()) {
      updateLevelComplete(dt);
      return;
    }

    if (!gameStateMachine.isPlaying()) return;

    // Move Pac-Man
    pacmanMoveAccum += dt;
    const pacInterval = getPacmanInterval();
    if (pacmanMoveAccum >= pacInterval) {
      pacmanMoveAccum -= pacInterval;
      updatePacmanMove();
    }

    // Move ghosts
    ghostMoveAccum += dt;
    const ghostInterval = getGhostInterval(GHOST_MODE.CHASE);
    if (ghostMoveAccum >= ghostInterval) {
      ghostMoveAccum -= ghostInterval;
      updateGhosts(dt);
    }

    // Update frightened timer
    if (state.frightenedTimer > 0) {
      const newTimer = state.frightenedTimer - dt;
      if (newTimer <= 0) {
        state = {
          ...state,
          frightenedTimer: 0,
          ghosts: state.ghosts.map((g) => {
            if (g.mode === GHOST_MODE.FRIGHTENED) {
              return { ...g, mode: state.currentGhostMode, frightenedTimer: 0 };
            }
            return g;
          }),
        };
      } else {
        state = { ...state, frightenedTimer: newTimer };
      }
    }

    // Ghost mode switching (scatter <-> chase)
    modeTimerAccum += dt;
    const modeInterval = Math.max(
      LEVEL.MIN_MODE_SWITCH_INTERVAL,
      ANIM.GHOST_MODE_SWITCH_INTERVAL - (level - 1) * LEVEL.GHOST_MODE_SWITCH_DECREASE_PER_LEVEL,
    );
    if (modeTimerAccum >= modeInterval) {
      modeTimerAccum = 0;
      const newMode = state.currentGhostMode === GHOST_MODE.SCATTER ? GHOST_MODE.CHASE : GHOST_MODE.SCATTER;
      state = {
        ...state,
        currentGhostMode: newMode,
        ghosts: state.ghosts.map((g) => {
          if (g.mode !== GHOST_MODE.FRIGHTENED && g.mode !== GHOST_MODE.EATEN && g.mode !== GHOST_MODE.IN_HOUSE && g.mode !== GHOST_MODE.LEAVING_HOUSE) {
            return { ...g, mode: newMode };
          }
          return g;
        }),
      };
    }

    // Ghost leave house timer
    ghostLeaveAccum += dt;
    if (ghostLeaveAccum >= ANIM.GHOST_LEAVE_HOUSE_DELAY) {
      ghostLeaveAccum = 0;
      releaseGhostFromHouse();
    }

    // Check collisions
    checkCollisions();
  }

  /**
   * Update ready screen timer.
   */
  function updateReady(dt) {
    readyAccum += dt;
    if (readyAccum >= ANIM.READY_DURATION) {
      readyTimerDone = true;
    }
  }

  /**
   * Update dying animation timer.
   */
  function updateDying(dt) {
    dyingAccum += dt;
    if (dyingAccum >= ANIM.DYING_DURATION) {
      dyingTimerDone = true;
      if (isGameOver(state)) {
        gameStateMachine.transition(GAME_STATE.GAME_OVER);
      } else {
        state = resetPositions(state, maze.playerStart, maze.ghostStarts);
        gameStateMachine.transition(GAME_STATE.READY);
        readyAccum = 0;
        readyTimerDone = false;
      }
    }
  }

  /**
   * Update level complete timer.
   */
  function updateLevelComplete(dt) {
    levelCompleteAccum += dt;
    if (levelCompleteAccum >= ANIM.LEVEL_COMPLETE_DURATION) {
      levelCompleteTimerDone = true;
    }
  }

  /**
   * Move Pac-Man one step: try nextDir first, then current dir.
   */
  function updatePacmanMove() {
    // Try queued direction first
    const nextDir = state.pacman.nextDir;
    if (nextDir && (nextDir.x !== 0 || nextDir.y !== 0)) {
      const moved = movePacman(state, nextDir);
      if (moved) {
        state = moved;
        collectItems();
        return;
      }
    }

    // Continue in current direction
    const curDir = state.pacman.dir;
    if (curDir && (curDir.x !== 0 || curDir.y !== 0)) {
      const moved = movePacman(state, curDir);
      if (moved) {
        state = moved;
        collectItems();
      }
    }
  }

  /**
   * Collect dots and power pellets at Pac-Man's current position.
   */
  function collectItems() {
    const dotResult = collectDot(state);
    if (dotResult.collected) {
      state = dotResult.state;
      const px = state.pacman.x * RENDER.CELL_SIZE + RENDER.CELL_SIZE / 2;
      const py = state.pacman.y * RENDER.CELL_SIZE + RENDER.CELL_SIZE / 2;
      particles.addEatDotEffect(px, py);
    }

    const pelletResult = collectPowerPellet(state, ANIM.POWER_PELLET_DURATION);
    if (pelletResult.collected) {
      state = pelletResult.state;
    }

    // Check level complete
    if (isLevelComplete(state)) {
      gameStateMachine.transition(GAME_STATE.LEVEL_COMPLETE);
      levelCompleteAccum = 0;
      levelCompleteTimerDone = false;
    }
  }

  /**
   * Update all ghosts.
   * Creates new ghost state array via map (immutable pattern).
   */
  function updateGhosts(dt) {
    const ghostHouseEntrance = { x: GHOST_HOUSE.ENTRANCE_X, y: GHOST_HOUSE.ENTRANCE_Y };

    const movedGhosts = state.ghosts.map((g) => {
      if (g.mode === GHOST_MODE.IN_HOUSE) {
        return g;
      }

      if (g.mode === GHOST_MODE.EATEN) {
        // Move toward ghost house entrance
        return moveGhost(g, ghostHouseEntrance, state.walls, state.mazeWidth, state.mazeHeight);
      }

      if (g.mode === GHOST_MODE.FRIGHTENED) {
        // Random movement
        const randDir = getRandomDirection(
          state.walls, g.x, g.y, state.mazeWidth, state.mazeHeight, g.dir,
        );
        const nx = g.x + randDir.x;
        const ny = g.y + randDir.y;
        if (nx >= 0 && nx < state.mazeWidth && ny >= 0 && ny < state.mazeHeight && !isWall(state.walls, nx, ny)) {
          return { ...g, x: nx, y: ny, dir: randDir };
        }
        return g;
      }

      // Normal: scatter or chase
      const target = getGhostTarget(g, state.pacman, state.ghosts, RENDER.GHOST_SCATTER_TARGETS);
      return moveGhost(g, target, state.walls, state.mazeWidth, state.mazeHeight);
    });

    // Check if eaten ghosts reached home and handle leaving house
    const finalGhosts = movedGhosts.map((g) => {
      if (g.mode === GHOST_MODE.EATEN) {
        const homeX = g.startX;
        const homeY = g.startY;
        if (Math.abs(g.x - homeX) <= 1 && Math.abs(g.y - homeY) <= 1) {
          return { ...g, mode: GHOST_MODE.LEAVING_HOUSE, x: homeX, y: homeY };
        }
      }
      if (g.mode === GHOST_MODE.LEAVING_HOUSE) {
        // Move up until out of house
        if (g.y <= maze.ghostHouse.yMin) {
          return { ...g, mode: state.currentGhostMode };
        }
        return { ...g, y: g.y - 1 };
      }
      return g;
    });

    state = { ...state, ghosts: finalGhosts };
  }

  /**
   * Release the next ghost from the house.
   * Only releases the first IN_HOUSE ghost found (one per timer tick).
   */
  function releaseGhostFromHouse() {
    let released = false;
    const releaseGhosts = state.ghosts.map((g) => {
      if (g.mode === GHOST_MODE.IN_HOUSE && !released) {
        released = true;
        return { ...g, mode: GHOST_MODE.LEAVING_HOUSE };
      }
      return g;
    });
    if (released) {
      state = { ...state, ghosts: releaseGhosts };
    }
  }

  /**
   * Check collisions between Pac-Man and ghosts.
   */
  function checkCollisions() {
    const collision = checkGhostCollision(state);
    if (!collision.hit) return;

    const ghost = state.ghosts[collision.ghostIndex];
    if (ghost.mode === GHOST_MODE.FRIGHTENED) {
      // Eat the ghost
      const result = eatGhost(state, collision.ghostIndex);
      state = result.state;
      const px = state.pacman.x * RENDER.CELL_SIZE + RENDER.CELL_SIZE / 2;
      const py = state.pacman.y * RENDER.CELL_SIZE + RENDER.CELL_SIZE / 2;
      particles.addEatGhostEffect(px, py);
      particles.addScoreFloat(px, py - RENDER.SCORE_FLOAT_Y_OFFSET, result.scoreGained);
    } else if (ghost.mode !== GHOST_MODE.EATEN && ghost.mode !== GHOST_MODE.IN_HOUSE && ghost.mode !== GHOST_MODE.LEAVING_HOUSE) {
      // Pac-Man dies
      state = pacmanDeath(state);
      const px = state.pacman.x * RENDER.CELL_SIZE + RENDER.CELL_SIZE / 2;
      const py = state.pacman.y * RENDER.CELL_SIZE + RENDER.CELL_SIZE / 2;
      particles.addDeathEffect(px, py);
      gameStateMachine.transition(GAME_STATE.DYING);
      dyingAccum = 0;
      dyingTimerDone = false;
    }
  }

  /**
   * Get a snapshot of all data needed for rendering.
   * Exposes only derived/public values -- internal accumulators are
   * converted to progress ratios or hidden entirely.
   * @returns {object}
   */
  function getSnapshot() {
    return {
      state,
      maze,
      level,
      particles: particles.getParticles(),
      gameState: gameStateMachine ? gameStateMachine.getState() : GAME_STATE.READY,
      readyTimerDone,
      dyingProgress: Math.min(1, dyingAccum / ANIM.DYING_DURATION),
      dyingTimerDone,
      levelCompleteTimerDone,
    };
  }

  /**
   * Get particle system reference.
   * @returns {object}
   */
  function getParticles() {
    return particles;
  }

  /**
   * Get parsed maze data.
   * @returns {object}
   */
  function getMaze() {
    return maze;
  }

  /**
   * Calculate total canvas pixel size.
   * @returns {{ width: number, height: number }}
   */
  function getPixelSize() {
    if (!maze) return { width: 0, height: 0 };
    return {
      width: maze.width * RENDER.CELL_SIZE + RENDER.CANVAS_PADDING * 2,
      height: maze.height * RENDER.CELL_SIZE + RENDER.CANVAS_PADDING * 2,
    };
  }

  return {
    start,
    processAction,
    update,
    getSnapshot,
    getParticles,
    getMaze,
    getPixelSize,
    setStateMachine,
  };
}

/**
 * @fileoverview Main Game class that coordinates all Tetris subsystems.
 * Manages the game loop, piece spawning, movement, rotation, and scoring.
 */

import { GameState, SPAWN_X, SPAWN_Y, getDropInterval, HIGH_SCORE_KEY } from '../config.js';
import { createPiece, getMatrix, getWallKickOffsets } from './tetromino.js';
import { createPlayfield, isValidPosition, lockPiece, getGhostY, hasBlocksInHiddenRows } from './playfield.js';
import { clearLines } from './lineClear.js';
import { calculateScore, calculateLevel, calculateSoftDropScore, calculateHardDropScore } from './scoring.js';
import { createBagRandomizer } from './bagRandomizer.js';

/**
 * Create a new Tetris game instance.
 * @param {object} [options]
 * @param {object} [options.stateMachine] - State machine instance
 * @param {object} [options.particleSystem] - Particle system for effects
 * @returns {object} Game API
 */
export function createGame(options = {}) {
  const { stateMachine, particleSystem } = options;

  /** @type {(string|null)[][]} */
  let playfield = createPlayfield();

  /** @type {{ type: string, x: number, y: number, rotation: number, matrix: number[][], color: string } | null} */
  let currentPiece = null;

  /** @type {{ type: string, x: number, y: number, rotation: number, matrix: number[][], color: string } | null} */
  let nextPiece = null;

  /** @type {ReturnType<typeof createBagRandomizer>} */
  const bagRandomizer = createBagRandomizer();

  /** @type {number} */
  let score = 0;

  /** @type {number} */
  let level = 1;

  /** @type {number} */
  let totalLinesCleared = 0;

  /** @type {number} */
  let dropTimer = 0;

  /** @type {number} */
  let dropInterval = getDropInterval(1);

  /** @type {number} */
  let highScore = 0;

  // Load high score from localStorage
  try {
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(HIGH_SCORE_KEY) : null;
    if (stored) highScore = parseInt(stored, 10) || 0;
  } catch (e) {
    // localStorage not available
  }

  /** @type {function[]} */
  const updateListeners = [];

  /**
   * Spawn a new piece at the top of the playfield.
   * @returns {boolean} True if piece spawned successfully
   */
  function spawnPiece() {
    if (!nextPiece) {
      nextPiece = createPiece(bagRandomizer.next(), SPAWN_X, SPAWN_Y);
    }
    currentPiece = nextPiece;
    nextPiece = createPiece(bagRandomizer.next(), SPAWN_X, SPAWN_Y);

    // Adjust spawn X for I piece (wider matrix)
    if (currentPiece.type === 'I') {
      currentPiece.x = SPAWN_X - 1;
    }

    if (!isValidPosition(playfield, currentPiece)) {
      // Game over
      return false;
    }
    return true;
  }

  /**
   * Move the current piece horizontally.
   * @param {number} dx - Direction (-1 left, +1 right)
   * @returns {boolean} True if move succeeded
   */
  function movePiece(dx) {
    if (!currentPiece) return false;
    const moved = { ...currentPiece, x: currentPiece.x + dx, matrix: currentPiece.matrix };
    if (isValidPosition(playfield, moved)) {
      currentPiece.x += dx;
      return true;
    }
    return false;
  }

  /**
   * Rotate the current piece with wall kick.
   * @param {number} direction - 1 for CW, -1 for CCW
   * @returns {boolean} True if rotation succeeded
   */
  function rotatePiece(direction) {
    if (!currentPiece) return false;
    if (currentPiece.type === 'O') return false; // O doesn't rotate

    const newRotation = ((currentPiece.rotation + direction) % 4 + 4) % 4;
    const newMatrix = getMatrix(currentPiece.type, newRotation);
    const kicks = getWallKickOffsets(currentPiece.type, currentPiece.rotation, newRotation);

    for (const [dx, dy] of kicks) {
      const testPiece = {
        ...currentPiece,
        matrix: newMatrix,
        rotation: newRotation,
        x: currentPiece.x + dx,
        y: currentPiece.y + dy,
      };
      if (isValidPosition(playfield, testPiece)) {
        currentPiece.rotation = newRotation;
        currentPiece.matrix = newMatrix;
        currentPiece.x += dx;
        currentPiece.y += dy;
        return true;
      }
    }
    return false;
  }

  /**
   * Move the current piece down by one cell.
   * @returns {boolean} True if piece moved down, false if locked
   */
  function dropPiece() {
    if (!currentPiece) return false;
    const moved = { ...currentPiece, y: currentPiece.y + 1, matrix: currentPiece.matrix };
    if (isValidPosition(playfield, moved)) {
      currentPiece.y += 1;
      return true;
    }
    // Lock the piece
    lockCurrentPiece();
    return false;
  }

  /**
   * Perform a soft drop (move down with scoring).
   */
  function softDrop() {
    if (dropPiece()) {
      score += calculateSoftDropScore(1);
    }
  }

  /**
   * Perform a hard drop (instant drop to bottom).
   */
  function hardDrop() {
    if (!currentPiece) return;
    const ghostY = getGhostY(playfield, currentPiece);
    const distance = ghostY - currentPiece.y;
    if (distance > 0) {
      score += calculateHardDropScore(distance);
      currentPiece.y = ghostY;
    }
    lockCurrentPiece();
  }

  /**
   * Lock the current piece and process line clears.
   */
  function lockCurrentPiece() {
    if (!currentPiece) return;

    playfield = lockPiece(playfield, currentPiece);

    const result = clearLines(playfield);
    if (result.linesCleared > 0) {
      playfield = result.newPlayfield;
      totalLinesCleared += result.linesCleared;
      score += calculateScore(result.linesCleared, level);
      level = calculateLevel(totalLinesCleared);
      dropInterval = getDropInterval(level);

      // Trigger particle effects
      if (particleSystem) {
        for (const row of result.clearedRows) {
          particleSystem.lineClearEffect(0, row, playfield[0].length);
        }
      }
    }

    currentPiece = null;

    // Check game over
    if (!spawnPiece()) {
      // Update high score
      if (score > highScore) {
        highScore = score;
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(HIGH_SCORE_KEY, String(highScore));
          }
        } catch (e) {
          // localStorage may be unavailable in sandboxed or SSR environments
          if (typeof console !== 'undefined' && console.warn) {
            console.warn('Failed to persist high score:', e.message);
          }
        }
      }
      if (stateMachine) {
        stateMachine.transition(GameState.GAME_OVER);
      }
    }
  }

  /**
   * Get the ghost piece Y position.
   * @returns {number}
   */
  function getGhostYPiece() {
    if (!currentPiece) return 0;
    return getGhostY(playfield, currentPiece);
  }

  /**
   * Update game logic by a time delta.
   * @param {number} dt - Time delta in milliseconds
   */
  function update(dt) {
    if (!stateMachine || !stateMachine.isPlaying()) return;

    dropTimer += dt;
    if (dropTimer >= dropInterval) {
      dropTimer -= dropInterval;
      dropPiece();
    }
  }

  /**
   * Start or restart the game.
   */
  function start() {
    playfield = createPlayfield();
    score = 0;
    level = 1;
    totalLinesCleared = 0;
    dropTimer = 0;
    dropInterval = getDropInterval(1);
    currentPiece = null;
    nextPiece = null;
    bagRandomizer.reset();
    spawnPiece();

    if (stateMachine) {
      stateMachine.transition(GameState.PLAYING);
    }
  }

  /**
   * Toggle pause state.
   */
  function togglePause() {
    if (!stateMachine) return;
    if (stateMachine.isPlaying()) {
      stateMachine.transition(GameState.PAUSED);
    } else if (stateMachine.isPaused()) {
      stateMachine.transition(GameState.PLAYING);
    }
  }

  /**
   * Get the current game state as a snapshot.
   * @returns {object}
   */
  function getSnapshot() {
    return {
      playfield: playfield.map(row => [...row]),
      currentPiece: currentPiece ? { ...currentPiece, matrix: currentPiece.matrix.map(r => [...r]) } : null,
      nextPiece: nextPiece ? { type: nextPiece.type, matrix: nextPiece.matrix, color: nextPiece.color } : null,
      ghostY: currentPiece ? getGhostYPiece() : 0,
      score,
      level,
      totalLinesCleared,
      highScore,
      state: stateMachine ? stateMachine.getState() : GameState.WAITING,
    };
  }

  return {
    update,
    start,
    togglePause,
    movePiece,
    rotatePiece,
    softDrop,
    hardDrop,
    dropPiece,
    getSnapshot,
    spawnPiece,
    getGhostY: getGhostYPiece,
    // Exposed for testing
    getState: () => stateMachine ? stateMachine.getState() : null,
  };
}

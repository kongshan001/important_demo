/**
 * @fileoverview Main game controller that coordinates all subsystems.
 * Manages game flow, level progression, score tracking, and localStorage.
 */

import { DIRECTION, ACTION, GAME_STATE, STORAGE } from '../config.js';
import { LEVELS, parseLevel } from './levels.js';
import { createGameState, movePlayer, isLevelComplete, isBoxAt, isTarget } from './gameState.js';
import { createHistory } from './history.js';
import { createStateMachine } from '../state.js';
import { createParticleSystem } from './particle.js';

/**
 * Create the main game controller.
 *
 * @param {object} [storage] - Storage backend (defaults to localStorage).
 * @returns {{ startLevel, move, undo, redo, resetLevel, update, getSnapshot,
 *             getStateMachine, getParticleSystem, getLevels, getUnlockedLevel,
 *             setUnlockedLevel, selectLevel, getCurrentLevelIndex, processAction,
 *             consumeBoxOnTarget, consumeLevelComplete }}
 */
export function createGame(storage = null) {
  const storageBackend = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  const stateMachine = createStateMachine();
  const particleSystem = createParticleSystem();
  const history = createHistory();

  let currentLevelIndex = 0;
  let gameState = null;

  // Event tracking fields -- separate from immutable game state
  let pendingBoxOnTarget = null;
  let pendingLevelComplete = false;

  // Level progression tracking
  let _unlockedLevelCount = _loadUnlockedCount();

  function _loadUnlockedCount() {
    if (!storageBackend) return 1;
    const val = storageBackend.getItem(STORAGE.UNLOCKED_PREFIX + 'count');
    return val ? parseInt(val, 10) : 1;
  }

  function _saveUnlockedCount(count) {
    if (!storageBackend) return;
    storageBackend.setItem(STORAGE.UNLOCKED_PREFIX + 'count', String(count));
  }

  function _getBestScore(levelIndex) {
    if (!storageBackend) return null;
    const val = storageBackend.getItem(STORAGE.BEST_SCORES_PREFIX + levelIndex);
    return val ? parseInt(val, 10) : null;
  }

  function _saveBestScore(levelIndex, moves) {
    if (!storageBackend) return;
    const current = _getBestScore(levelIndex);
    if (current === null || moves < current) {
      storageBackend.setItem(STORAGE.BEST_SCORES_PREFIX + levelIndex, String(moves));
    }
  }

  /**
   * Start a level by index.
   * @param {number} levelIndex - Zero-based level index.
   */
  function startLevel(levelIndex) {
    if (levelIndex < 0 || levelIndex >= LEVELS.length) return;

    currentLevelIndex = levelIndex;
    const parsed = parseLevel(LEVELS[levelIndex]);
    gameState = createGameState(parsed);
    history.clear();
    particleSystem.clear();
    pendingBoxOnTarget = null;
    pendingLevelComplete = false;
    stateMachine.transition(GAME_STATE.PLAYING);
  }

  /**
   * Execute a move in the given direction.
   * @param {{x:number,y:number}} direction - Direction from DIRECTION.
   */
  function move(direction) {
    if (!gameState || !stateMachine.isPlaying()) return;

    // Save current state for undo
    const prevState = {
      playerPos: { ...gameState.playerPos },
      boxPositions: gameState.boxPositions.map((b) => ({ ...b })),
      moves: gameState.moves,
    };

    const newState = movePlayer(gameState, direction);
    if (newState === null) return;

    // Track which box moved for particle effects
    let lastMovedBox = null;
    for (let i = 0; i < prevState.boxPositions.length; i++) {
      if (
        prevState.boxPositions[i].x !== newState.boxPositions[i].x ||
        prevState.boxPositions[i].y !== newState.boxPositions[i].y
      ) {
        lastMovedBox = { ...newState.boxPositions[i] };
        break;
      }
    }

    history.push(prevState);
    gameState = newState;

    // Check if moved box landed on target -- tracked separately
    if (lastMovedBox && isTarget(gameState, lastMovedBox.x, lastMovedBox.y)) {
      pendingBoxOnTarget = { ...lastMovedBox };
    }

    // Check level complete -- tracked separately
    if (isLevelComplete(gameState)) {
      stateMachine.transition(GAME_STATE.LEVEL_COMPLETE);
      _saveBestScore(currentLevelIndex, gameState.moves);

      // Unlock next level
      const nextUnlocked = Math.min(currentLevelIndex + 2, LEVELS.length);
      if (nextUnlocked > _unlockedLevelCount) {
        _unlockedLevelCount = nextUnlocked;
        _saveUnlockedCount(_unlockedLevelCount);
      }

      pendingLevelComplete = true;
    }
  }

  /**
   * Undo the last move.
   */
  function undo() {
    if (!gameState || !stateMachine.isPlaying()) return;
    if (!history.canUndo()) return;

    const current = {
      playerPos: { ...gameState.playerPos },
      boxPositions: gameState.boxPositions.map((b) => ({ ...b })),
      moves: gameState.moves,
    };

    // Use the simplified undo API -- pass current state for redo tracking
    const prev = history.undo(current);
    if (prev) {
      gameState = {
        ...gameState,
        playerPos: prev.playerPos,
        boxPositions: prev.boxPositions,
        moves: prev.moves,
      };
    }
  }

  /**
   * Redo a previously undone move.
   */
  function redo() {
    if (!gameState || !stateMachine.isPlaying()) return;
    if (!history.canRedo()) return;

    const current = {
      playerPos: { ...gameState.playerPos },
      boxPositions: gameState.boxPositions.map((b) => ({ ...b })),
      moves: gameState.moves,
    };

    // Use the simplified redo API -- pass current state for undo tracking
    const next = history.redo(current);
    if (next) {
      gameState = {
        ...gameState,
        playerPos: next.playerPos,
        boxPositions: next.boxPositions,
        moves: next.moves,
      };
    }
  }

  /**
   * Reset the current level to its initial state.
   */
  function resetLevel() {
    if (currentLevelIndex < 0 || currentLevelIndex >= LEVELS.length) return;
    startLevel(currentLevelIndex);
  }

  /**
   * Update game logic (called each frame).
   * @param {number} dt - Delta time in milliseconds.
   */
  function update(dt) {
    particleSystem.update(dt);
  }

  /**
   * Consume and return the pending box-on-target event, if any.
   * Returns the event data and clears it.
   * @returns {{ x: number, y: number }|null}
   */
  function consumeBoxOnTarget() {
    const event = pendingBoxOnTarget;
    pendingBoxOnTarget = null;
    return event;
  }

  /**
   * Consume and return the pending level-complete event, if any.
   * Returns true if there was a pending event, false otherwise.
   * @returns {boolean}
   */
  function consumeLevelComplete() {
    const event = pendingLevelComplete;
    pendingLevelComplete = false;
    return event;
  }

  /**
   * Get a snapshot of the current game state for rendering.
   * @returns {object|null}
   */
  function getSnapshot() {
    if (!gameState) return null;

    return {
      gameState: {
        walls: gameState.walls,
        targets: gameState.targets,
        boxPositions: gameState.boxPositions,
        playerPos: gameState.playerPos,
        width: gameState.width,
        height: gameState.height,
        moves: gameState.moves,
      },
      levelIndex: currentLevelIndex,
      levelName: LEVELS[currentLevelIndex]?.name || '',
      stateName: stateMachine.getState(),
      bestScore: _getBestScore(currentLevelIndex),
      canUndo: history.canUndo(),
      canRedo: history.canRedo(),
    };
  }

  /**
   * Process an input action.
   * @param {string} action - Action from ACTION constants.
   */
  function processAction(action) {
    switch (action) {
      case ACTION.MOVE_UP:
        move(DIRECTION.UP);
        break;
      case ACTION.MOVE_DOWN:
        move(DIRECTION.DOWN);
        break;
      case ACTION.MOVE_LEFT:
        move(DIRECTION.LEFT);
        break;
      case ACTION.MOVE_RIGHT:
        move(DIRECTION.RIGHT);
        break;
      case ACTION.UNDO:
        undo();
        break;
      case ACTION.REDO:
        redo();
        break;
      case ACTION.RESET:
        resetLevel();
        break;
      case ACTION.SELECT_LEVEL:
        stateMachine.transition(GAME_STATE.LEVEL_SELECT);
        break;
      case ACTION.PAUSE:
        if (stateMachine.isPlaying()) {
          stateMachine.transition(GAME_STATE.PAUSED);
        } else if (stateMachine.isPaused()) {
          stateMachine.transition(GAME_STATE.PLAYING);
        }
        break;
    }
  }

  /**
   * Select a level from the level select screen.
   * @param {number} index - Zero-based level index.
   * @returns {boolean} True if selection was valid.
   */
  function selectLevel(index) {
    if (index < 0 || index >= LEVELS.length) return false;
    if (index >= _unlockedLevelCount) return false;
    startLevel(index);
    return true;
  }

  /**
   * Get the list of all levels with their unlock/completion status.
   * @returns {Array<{id:number,name:string,unlocked:boolean,best:number|null}>}
   */
  function getLevels() {
    return LEVELS.map((level, i) => ({
      id: level.id,
      name: level.name,
      unlocked: i < _unlockedLevelCount,
      best: _getBestScore(i),
    }));
  }

  /**
   * Get the number of unlocked levels.
   * @returns {number}
   */
  function getUnlockedLevel() {
    return _unlockedLevelCount;
  }

  /**
   * Force-set the unlocked level count (for testing).
   * @param {number} count
   */
  function setUnlockedLevel(count) {
    _unlockedLevelCount = count;
    _saveUnlockedCount(count);
  }

  function getCurrentLevelIndex() {
    return currentLevelIndex;
  }

  return {
    startLevel,
    move,
    undo,
    redo,
    resetLevel,
    update,
    getSnapshot,
    processAction,
    selectLevel,
    getLevels,
    getUnlockedLevel,
    setUnlockedLevel,
    getCurrentLevelIndex,
    consumeBoxOnTarget,
    consumeLevelComplete,
    getStateMachine: () => stateMachine,
    getParticleSystem: () => particleSystem,
  };
}

import { GRID, RULE, SCORE, GAME_STATE } from '../config.js';
import { cloneGrid, isGridEmpty, getRemainingCount, shuffleGrid, ensureSolvable } from './grid.js';
import { findPath, hasValidMove, findHint } from './pathfinder.js';

/**
 * Create an initial game state for a given level.
 * @param {object} levelConfig - { rows, cols, patternCount, timeLimit, level }
 * @param {number[][]} grid - pre-generated grid
 * @returns {object} initial state
 */
export function createInitialState(levelConfig, grid) {
  return {
    grid,
    selected: null,           // { row, col } or null
    score: 0,
    combo: 0,
    comboTimer: 0,            // milliseconds remaining for combo window
    level: levelConfig.level,
    rows: levelConfig.rows,
    cols: levelConfig.cols,
    patternCount: levelConfig.patternCount,
    timeLeft: levelConfig.timeLimit,
    timeLimit: levelConfig.timeLimit,
    hintsLeft: RULE.MAX_HINTS,
    shufflesLeft: RULE.MAX_SHUFFLES,
    gameState: GAME_STATE.PLAYING,
    matchedPath: null,         // path array for rendering the connection line
    matchTime: 0,              // time when match happened (for animation)
    removingTiles: null,       // [{row, col}] tiles being removed (for animation)
    hintHighlight: null,       // { posA, posB, path } for hint display
    message: null,             // overlay message
    timeBonus: 0,              // time bonus at level complete
  };
}

/**
 * Select a tile. If no tile was selected, select it.
 * If same tile is selected, deselect it.
 * If a different tile is selected, attempt a match.
 * @param {object} state
 * @param {number} row
 * @param {number} col
 * @returns {object} new state
 */
export function selectTile(state, row, col) {
  // Can't select empty tiles
  if (state.grid[row][col] === GRID.EMPTY) return state;

  const clickedPos = { row, col };

  // No prior selection -- select this tile
  if (!state.selected) {
    return { ...state, selected: clickedPos, hintHighlight: null };
  }

  // Clicked the same tile -- deselect
  if (state.selected.row === row && state.selected.col === col) {
    return { ...state, selected: null };
  }

  // Try to match with the previously selected tile
  const path = findPath(state.grid, state.selected, clickedPos);
  if (path) {
    return matchSuccess(state, state.selected, clickedPos, path);
  }

  // No match -- select the new tile instead
  return { ...state, selected: clickedPos, hintHighlight: null };
}

/**
 * Process a successful match.
 * @param {object} state
 * @param {{row:number,col:number}} posA
 * @param {{row:number,col:number}} posB
 * @param {array} path
 * @returns {object} new state
 */
function matchSuccess(state, posA, posB, path) {
  const newGrid = cloneGrid(state.grid);
  newGrid[posA.row][posA.col] = GRID.EMPTY;
  newGrid[posB.row][posB.col] = GRID.EMPTY;

  // Combo logic
  let newCombo = state.combo + 1;
  let newComboTimer = RULE.COMBO_TIMEOUT_MS;
  let newScore = state.score + SCORE.BASE_MATCH;

  // Combo bonus: extra points for consecutive combos
  if (newCombo >= 2) {
    const comboBonus = Math.floor(SCORE.BASE_MATCH * SCORE.COMBO_MULTIPLIER * (newCombo - 1));
    newScore += comboBonus;
  }

  const newState = {
    ...state,
    grid: newGrid,
    selected: null,
    score: newScore,
    combo: newCombo,
    comboTimer: newComboTimer,
    matchedPath: path,
    removingTiles: [posA, posB],
    hintHighlight: null,
  };

  return newState;
}

/**
 * Update combo timer. Called each frame.
 * @param {object} state
 * @param {number} dt - delta time in milliseconds
 * @returns {object} new state
 */
export function updateCombo(state, dt) {
  if (state.combo <= 0) return state;

  const newTimer = state.comboTimer - dt;
  if (newTimer <= 0) {
    return { ...state, combo: 0, comboTimer: 0 };
  }
  return { ...state, comboTimer: newTimer };
}

/**
 * Update the game timer. Called each frame.
 * @param {object} state
 * @param {number} dt - delta time in milliseconds
 * @returns {object} new state with updated timeLeft
 */
export function updateTimer(state, dt) {
  const newTime = state.timeLeft - dt / 1000;
  if (newTime <= 0) {
    return {
      ...state,
      timeLeft: 0,
      gameState: GAME_STATE.GAME_OVER,
      message: 'Game Over',
    };
  }
  return { ...state, timeLeft: newTime };
}

/**
 * Check if the level is complete (grid empty).
 * @param {object} state
 * @returns {object} new state with level complete or unchanged
 */
export function checkLevelComplete(state) {
  if (!isGridEmpty(state.grid)) return state;

  const timeBonus = Math.floor(state.timeLeft * SCORE.TIME_BONUS_FACTOR);
  return {
    ...state,
    gameState: GAME_STATE.LEVEL_COMPLETE,
    timeBonus,
    score: state.score + timeBonus,
    message: 'Level Complete',
  };
}

/**
 * Check if the grid has no valid moves and auto-shuffle if needed.
 * @param {object} state
 * @returns {object} new state (possibly shuffled)
 */
export function checkAndAutoShuffle(state) {
  if (getRemainingCount(state.grid) === 0) return state;
  if (hasValidMove(state.grid)) return state;

  // Auto shuffle
  const newGrid = shuffleGrid(state.grid, hasValidMove);
  return { ...state, grid: newGrid, selected: null };
}

/**
 * Use a hint. Returns state with hint highlight data.
 * @param {object} state
 * @returns {object} new state with hint or unchanged
 */
export function useHint(state) {
  if (state.hintsLeft <= 0) return state;

  const hint = findHint(state.grid);
  if (!hint) return state;

  return {
    ...state,
    hintsLeft: state.hintsLeft - 1,
    hintHighlight: hint,
    selected: null,
  };
}

/**
 * Shuffle remaining tiles.
 * @param {object} state
 * @returns {object} new state with shuffled grid
 */
export function shuffleRemaining(state) {
  if (state.shufflesLeft <= 0) return state;

  const newGrid = shuffleGrid(state.grid, hasValidMove);
  return {
    ...state,
    grid: newGrid,
    shufflesLeft: state.shufflesLeft - 1,
    selected: null,
    hintHighlight: null,
  };
}

/**
 * Clear the matched path and removing tiles (after animation completes).
 * @param {object} state
 * @returns {object}
 */
export function clearAnimations(state) {
  return {
    ...state,
    matchedPath: null,
    removingTiles: null,
  };
}

/**
 * Get a snapshot of the current game state for rendering.
 * @param {object} state
 * @returns {object}
 */
export function getSnapshot(state) {
  return {
    grid: state.grid,
    rows: state.rows,
    cols: state.cols,
    selected: state.selected,
    score: state.score,
    combo: state.combo,
    level: state.level,
    timeLeft: state.timeLeft,
    hintsLeft: state.hintsLeft,
    shufflesLeft: state.shufflesLeft,
    gameState: state.gameState,
    matchedPath: state.matchedPath,
    removingTiles: state.removingTiles,
    hintHighlight: state.hintHighlight,
    message: state.message,
    timeBonus: state.timeBonus,
    patternCount: state.patternCount,
  };
}

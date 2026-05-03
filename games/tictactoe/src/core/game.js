/**
 * @fileoverview Main game controller for Tic-Tac-Toe.
 * Coordinates board state, AI, history, scores, and particles.
 * Uses immutable state pattern: all mutations return new state objects.
 */

import {
  PLAYER,
  GAME_STATE,
  GAME_MODE,
  SCORE_KEY_X,
  SCORE_KEY_O,
  SCORE_KEY_DRAW,
  UI_TEXT,
  CANVAS_CENTER_X,
  CANVAS_CENTER_Y,
  UNDO_BATCH_PVP,
  UNDO_BATCH_AI,
} from '../config.js';
import {
  createEmptyBoard,
  placeMarker,
  checkWinner,
  checkDraw,
  isGameOver,
  getNextPlayer,
  isValidMove,
} from './boardState.js';
import { getBestMove } from './ai.js';
import { undoSteps } from './history.js';
import {
  createWinParticles,
  createDrawParticles,
} from './particle.js';

/**
 * Create the initial game state.
 * @returns {Object} Fresh game state.
 */
export function createInitialState() {
  return {
    board: createEmptyBoard(),
    currentPlayer: PLAYER.X,
    winner: null,
    winLine: null,
    isDraw: false,
    mode: null,
    state: GAME_STATE.MODE_SELECT,
    history: { past: [] },
    scores: loadScores(),
    particles: [],
    animatingCells: {},
    winLineAnimProgress: 0,
    aiPending: false,
  };
}

/**
 * Load scores from localStorage.
 * @returns {{ x: number, o: number, draw: number }}
 */
export function loadScores() {
  try {
    const x = parseInt(localStorage.getItem(SCORE_KEY_X) || '0', 10);
    const o = parseInt(localStorage.getItem(SCORE_KEY_O) || '0', 10);
    const draw = parseInt(localStorage.getItem(SCORE_KEY_DRAW) || '0', 10);
    return { x, o, draw };
  } catch {
    return { x: 0, o: 0, draw: 0 };
  }
}

/**
 * Save scores to localStorage.
 * @param {{ x: number, o: number, draw: number }} scores
 * @returns {{ x: number, o: number, draw: number }} The same scores object.
 */
export function saveScores(scores) {
  try {
    localStorage.setItem(SCORE_KEY_X, String(scores.x));
    localStorage.setItem(SCORE_KEY_O, String(scores.o));
    localStorage.setItem(SCORE_KEY_DRAW, String(scores.draw));
  } catch {
    // localStorage unavailable in test env
  }
  return scores;
}

/**
 * Start a new game with the given mode.
 * @param {Object} state - Current game state.
 * @param {string} mode - GAME_MODE.PVP or GAME_MODE.AI.
 * @returns {Object} New game state with fresh board.
 */
export function startGame(state, mode) {
  const board = createEmptyBoard();
  return {
    ...state,
    board,
    currentPlayer: PLAYER.X,
    winner: null,
    winLine: null,
    isDraw: false,
    mode,
    state: GAME_STATE.PLAYING,
    history: { past: [] },
    particles: [],
    animatingCells: {},
    winLineAnimProgress: 0,
    aiPending: false,
  };
}

/**
 * Create a snapshot of the current game state for undo.
 * @param {Object} state - Current game state.
 * @returns {{ board: Array, currentPlayer: string }}
 */
function createSnapshot(state) {
  return {
    board: state.board,
    currentPlayer: state.currentPlayer,
  };
}

/**
 * Process a player's move at the given cell index.
 * @param {Object} state - Current game state.
 * @param {number} cellIndex - Target cell (0-8).
 * @param {number} [timestamp=Date.now()] - Timestamp for animation.
 * @returns {Object} New game state after the move.
 */
export function processMove(state, cellIndex, timestamp) {
  if (state.state !== GAME_STATE.PLAYING) return state;
  if (!isValidMove(state.board, cellIndex)) return state;

  const now = timestamp ?? Date.now();
  const newBoard = placeMarker(state.board, cellIndex, state.currentPlayer);
  // Push pre-move state into past for undo
  const preMoveSnapshot = createSnapshot(state);
  const newHistory = {
    past: [...state.history.past, preMoveSnapshot],
  };

  const result = checkWinner(newBoard);
  const draw = !result.winner && checkDraw(newBoard);

  const newState = {
    ...state,
    board: newBoard,
    history: newHistory,
    animatingCells: {
      ...state.animatingCells,
      [cellIndex]: { startTime: now, marker: state.currentPlayer },
    },
  };

  if (result.winner) {
    return handleGameEnd(newState, result.winner, result.line, false);
  }
  if (draw) {
    return handleGameEnd(newState, null, null, true);
  }

  const nextPlayer = getNextPlayer(state.currentPlayer);

  // If AI mode and it's AI's turn
  if (state.mode === GAME_MODE.AI && nextPlayer === PLAYER.O) {
    return {
      ...newState,
      currentPlayer: nextPlayer,
      state: GAME_STATE.AI_THINKING,
      aiPending: true,
    };
  }

  return {
    ...newState,
    currentPlayer: nextPlayer,
  };
}

/**
 * Process AI's move.
 * @param {Object} state - Current game state.
 * @param {number} [timestamp=Date.now()] - Timestamp for animation.
 * @returns {Object} New game state after AI move.
 */
export function processAIMove(state, timestamp) {
  if (state.state !== GAME_STATE.AI_THINKING || !state.aiPending) return state;

  const now = timestamp ?? Date.now();
  const aiMove = getBestMove(state.board);
  const newBoard = placeMarker(state.board, aiMove, PLAYER.O);
  // Push pre-move state into past for undo
  const preMoveSnapshot = createSnapshot(state);
  const newHistory = {
    past: [...state.history.past, preMoveSnapshot],
  };

  const result = checkWinner(newBoard);
  const draw = !result.winner && checkDraw(newBoard);

  const newState = {
    ...state,
    board: newBoard,
    history: newHistory,
    aiPending: false,
    animatingCells: {
      ...state.animatingCells,
      [aiMove]: { startTime: now, marker: PLAYER.O },
    },
  };

  if (result.winner) {
    return handleGameEnd(newState, result.winner, result.line, false);
  }
  if (draw) {
    return handleGameEnd(newState, null, null, true);
  }

  return {
    ...newState,
    currentPlayer: PLAYER.X,
    state: GAME_STATE.PLAYING,
  };
}

/**
 * Handle game end (win or draw).
 * @param {Object} state - Current game state.
 * @param {string|null} winner - Winning player or null.
 * @param {Array<number>|null} winLine - Winning line indices or null.
 * @param {boolean} isDraw - Whether it's a draw.
 * @returns {Object} New game state with game over data.
 */
function handleGameEnd(state, winner, winLine, isDraw) {
  const scores = { ...state.scores };
  if (winner === PLAYER.X) scores.x++;
  else if (winner === PLAYER.O) scores.o++;
  else scores.draw++;
  saveScores(scores);

  const centerX = CANVAS_CENTER_X;
  const centerY = CANVAS_CENTER_Y;
  const particles = winner
    ? createWinParticles(centerX, centerY)
    : createDrawParticles(centerX, centerY);

  return {
    ...state,
    winner,
    winLine,
    isDraw,
    state: GAME_STATE.GAME_OVER,
    scores,
    particles,
    winLineAnimProgress: 0,
  };
}

/**
 * Undo the last move(s).
 * In PVP mode: undo 2 steps (opponent + self).
 * In AI mode: undo 2 steps (AI + player).
 * Uses history.js undoSteps for the actual undo logic.
 * @param {Object} state - Current game state.
 * @returns {Object} New game state after undo.
 */
export function processUndo(state) {
  const steps = state.mode === GAME_MODE.AI ? UNDO_BATCH_AI : UNDO_BATCH_PVP;
  if (state.state !== GAME_STATE.PLAYING) return state;
  if (state.history.past.length < steps) return state;

  // Build a history.js-compatible structure and use undoSteps
  const historyLike = { past: state.history.past, present: {} };
  const result = undoSteps(historyLike, steps);

  const snapshot = result.history.present;

  return {
    ...state,
    board: [...snapshot.board],
    currentPlayer: snapshot.currentPlayer,
    history: { past: result.history.past },
    winner: null,
    winLine: null,
    isDraw: false,
    particles: [],
    animatingCells: {},
    winLineAnimProgress: 0,
  };
}

/**
 * Return to mode selection screen.
 * @param {Object} state - Current game state.
 * @returns {Object} New game state in MODE_SELECT.
 */
export function goToModeSelect(state) {
  return {
    ...state,
    state: GAME_STATE.MODE_SELECT,
    board: createEmptyBoard(),
    winner: null,
    winLine: null,
    isDraw: false,
    particles: [],
    animatingCells: {},
    aiPending: false,
  };
}

/**
 * Clear all scores.
 * @param {Object} state - Current game state.
 * @returns {Object} New game state with reset scores.
 */
export function clearScores(state) {
  const scores = { x: 0, o: 0, draw: 0 };
  saveScores(scores);
  return { ...state, scores };
}

/**
 * Get the result message for the current game state.
 * @param {Object} state - Current game state.
 * @returns {string} Result message.
 */
export function getResultMessage(state) {
  if (state.winner === PLAYER.X) return UI_TEXT.WIN_X;
  if (state.winner === PLAYER.O) return UI_TEXT.WIN_O;
  if (state.isDraw) return UI_TEXT.DRAW;
  return '';
}

/**
 * Check if undo is available in the current state.
 * @param {Object} state - Current game state.
 * @returns {boolean}
 */
export function canPerformUndo(state) {
  if (state.state !== GAME_STATE.PLAYING) return false;
  const steps = state.mode === GAME_MODE.AI ? UNDO_BATCH_AI : UNDO_BATCH_PVP;
  return state.history.past.length >= steps;
}

/**
 * Update particle animations.
 * @param {Object} state - Current game state.
 * @param {Array<Object>} updatedParticles - Updated particle array.
 * @returns {Object} New game state.
 */
export function updateParticlesState(state, updatedParticles) {
  return { ...state, particles: updatedParticles };
}

/**
 * Update win line animation progress.
 * @param {Object} state - Current game state.
 * @param {number} progress - Animation progress (0-1).
 * @returns {Object} New game state.
 */
export function updateWinLineProgress(state, progress) {
  return { ...state, winLineAnimProgress: progress };
}

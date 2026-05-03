/**
 * @fileoverview Minimax AI algorithm for Tic-Tac-Toe.
 * Pure functions with no DOM dependencies. The AI plays as PLAYER.O
 * and uses Minimax with alpha-beta pruning for optimal play.
 */

import {
  PLAYER,
  MINIMAX_WIN_SCORE,
  MINIMAX_LOSE_SCORE,
  MINIMAX_DRAW_SCORE,
} from '../config.js';
import {
  checkWinner,
  checkDraw,
  getEmptyCells,
  placeMarker,
} from './boardState.js';

/**
 * Minimax algorithm with alpha-beta pruning.
 * Recursively evaluates all possible moves to find the optimal play.
 * @param {Array<string|null>} board - Current board state.
 * @param {number} depth - Current recursion depth.
 * @param {boolean} isMaximizing - True if it's the AI's turn (maximizing).
 * @param {number} alpha - Alpha value for pruning.
 * @param {number} beta - Beta value for pruning.
 * @returns {number} Best score achievable from this state.
 */
export function minimax(board, depth, isMaximizing, alpha, beta) {
  const { winner } = checkWinner(board);
  if (winner === PLAYER.O) return MINIMAX_WIN_SCORE - depth;
  if (winner === PLAYER.X) return MINIMAX_LOSE_SCORE + depth;
  if (checkDraw(board)) return MINIMAX_DRAW_SCORE;

  const emptyCells = getEmptyCells(board);

  if (isMaximizing) {
    let best = -Infinity;
    for (const idx of emptyCells) {
      const newBoard = placeMarker(board, idx, PLAYER.O);
      const score = minimax(newBoard, depth + 1, false, alpha, beta);
      best = Math.max(best, score);
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const idx of emptyCells) {
      const newBoard = placeMarker(board, idx, PLAYER.X);
      const score = minimax(newBoard, depth + 1, true, alpha, beta);
      best = Math.min(best, score);
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
}

/**
 * Find the best move for the AI (PLAYER.O).
 * Evaluates all empty cells and returns the index with the highest score.
 * @param {Array<string|null>} board - Current board state.
 * @returns {number} The index of the best move (0-8).
 * @throws {Error} If the board is full or already has a winner.
 */
export function getBestMove(board) {
  const emptyCells = getEmptyCells(board);
  if (emptyCells.length === 0) {
    throw new Error('No available moves');
  }
  const { winner } = checkWinner(board);
  if (winner !== null) {
    throw new Error('Game already has a winner');
  }

  let bestScore = -Infinity;
  let bestMove = emptyCells[0];

  for (const idx of emptyCells) {
    const newBoard = placeMarker(board, idx, PLAYER.O);
    const score = minimax(newBoard, 1, false, -Infinity, Infinity);
    if (score > bestScore) {
      bestScore = score;
      bestMove = idx;
    }
  }

  return bestMove;
}

/**
 * Check if the AI can force a win from the current board position.
 * Useful for testing that the AI plays optimally.
 * @param {Array<string|null>} board - Current board state.
 * @returns {boolean} True if the AI can guarantee a win or draw.
 */
export function canAIForceDrawOrBetter(board) {
  const score = minimax(board, 0, true, -Infinity, Infinity);
  return score >= MINIMAX_DRAW_SCORE;
}

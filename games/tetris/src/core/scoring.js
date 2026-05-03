/**
 * @fileoverview Scoring and level progression pure functions.
 * Implements the classic Tetris scoring system.
 */

import { LINE_SCORES, LINES_PER_LEVEL, SOFT_DROP_SCORE, HARD_DROP_SCORE } from '../config.js';

/**
 * Calculate score for clearing lines at a given level.
 * @param {number} linesCleared - Number of lines cleared (0-4)
 * @param {number} level - Current game level (1-based)
 * @returns {number} Points awarded
 */
export function calculateScore(linesCleared, level) {
  if (linesCleared < 0 || linesCleared > 4) {
    return 0;
  }
  return (LINE_SCORES[linesCleared] || 0) * level;
}

/**
 * Calculate the level based on total lines cleared.
 * @param {number} totalLinesCleared - Total number of lines cleared so far
 * @returns {number} Current level (1-based)
 */
export function calculateLevel(totalLinesCleared) {
  return Math.floor(totalLinesCleared / LINES_PER_LEVEL) + 1;
}

/**
 * Calculate soft drop bonus score.
 * @param {number} cellsDropped - Number of cells soft-dropped
 * @returns {number} Bonus points
 */
export function calculateSoftDropScore(cellsDropped) {
  return cellsDropped * SOFT_DROP_SCORE;
}

/**
 * Calculate hard drop bonus score.
 * @param {number} cellsDropped - Number of cells hard-dropped
 * @returns {number} Bonus points
 */
export function calculateHardDropScore(cellsDropped) {
  return cellsDropped * HARD_DROP_SCORE;
}

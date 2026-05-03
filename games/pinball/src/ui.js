/**
 * @fileoverview UI panel manager.
 * Updates DOM elements for score, high score, balls, level, combo display.
 * Zero innerHTML -- uses textContent and createElement only.
 */

import { HIGH_SCORE_KEY } from './config.js';

/**
 * Create a UI manager.
 * @returns {{ init: () => void, update: (snapshot: object) => void }}
 */
export function createUI() {
  let scoreEl = null;
  let highScoreEl = null;
  let ballsEl = null;
  let levelEl = null;
  let comboEl = null;

  /**
   * Initialize DOM element references.
   */
  function init() {
    if (typeof document === 'undefined') return;
    scoreEl = document.getElementById('score-value');
    highScoreEl = document.getElementById('high-score-value');
    ballsEl = document.getElementById('balls-value');
    levelEl = document.getElementById('level-value');
    comboEl = document.getElementById('combo-value');
  }

  /**
   * Update UI elements with current game state.
   * @param {object} snapshot - Game state snapshot
   */
  function update(snapshot) {
    if (scoreEl) scoreEl.textContent = snapshot.score;
    if (highScoreEl) highScoreEl.textContent = snapshot.highScore;
    if (ballsEl) ballsEl.textContent = snapshot.ballsRemaining;
    if (levelEl) levelEl.textContent = snapshot.currentLevel;
    if (comboEl) {
      comboEl.textContent = snapshot.comboActive ? `x${snapshot.comboMultiplier}` : '-';
    }

    // Persist high score
    try {
      if (typeof localStorage !== 'undefined' && snapshot.highScore > 0) {
        const stored = parseInt(localStorage.getItem(HIGH_SCORE_KEY), 10) || 0;
        if (snapshot.highScore > stored) {
          localStorage.setItem(HIGH_SCORE_KEY, String(snapshot.highScore));
        }
      }
    } catch (e) { /* noop */ }
  }

  return { init, update };
}

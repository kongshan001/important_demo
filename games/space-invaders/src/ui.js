/**
 * @fileoverview UI panel manager.
 * Updates DOM elements for score, high score, level, lives display.
 * Zero innerHTML -- uses textContent and createElement only.
 */

import { HIGH_SCORE_KEY, PLAYER_LIVES, PLAYER_COLOR } from './config.js';

/**
 * Create a UI manager.
 * @returns {{ init: () => void, update: (snapshot: object) => void }}
 */
export function createUI() {
  let scoreEl = null;
  let highScoreEl = null;
  let levelEl = null;
  let livesEl = null;

  /**
   * Initialize DOM element references.
   */
  function init() {
    if (typeof document === 'undefined') return;
    scoreEl = document.getElementById('score-value');
    highScoreEl = document.getElementById('high-score-value');
    levelEl = document.getElementById('level-value');
    livesEl = document.getElementById('lives-value');
  }

  /**
   * Update UI elements with current game state.
   * @param {object} snapshot - Game state snapshot
   */
  function update(snapshot) {
    if (scoreEl) scoreEl.textContent = snapshot.score;
    if (highScoreEl) highScoreEl.textContent = snapshot.highScore;
    if (levelEl) levelEl.textContent = snapshot.level;
    if (livesEl) {
      // Clear and rebuild lives display
      while (livesEl.firstChild) {
        livesEl.removeChild(livesEl.firstChild);
      }
      for (let i = 0; i < snapshot.lives; i++) {
        const icon = document.createElement('span');
        icon.textContent = '▶'; // triangle for ship icon
        icon.style.color = PLAYER_COLOR;
        icon.style.marginRight = '2px';
        livesEl.appendChild(icon);
      }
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

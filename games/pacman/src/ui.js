/**
 * @fileoverview UI panel manager for Pac-Man.
 * Updates the side panel DOM elements to display score, high score,
 * lives, and level information. Uses only DOM API, zero innerHTML.
 */

import { UI_TEXT, RENDER, STORAGE } from './config.js';

/**
 * Create a UI manager.
 *
 * @returns {{ init, update, getHighScore, setHighScore }}
 */
export function createUI() {
  let scoreEl = null;
  let highScoreEl = null;
  let livesEl = null;
  let levelEl = null;

  /**
   * Initialize DOM references.
   */
  function init() {
    scoreEl = document.getElementById('score-count');
    highScoreEl = document.getElementById('high-score-count');
    livesEl = document.getElementById('lives-count');
    levelEl = document.getElementById('level-name');
  }

  /**
   * Update the UI panel with current game snapshot data.
   * @param {{ state: { score: number, lives: number, level: number } }} snapshot
   */
  function update(snapshot) {
    if (!snapshot || !snapshot.state) return;

    const { score, lives, level } = snapshot.state;

    if (scoreEl) {
      scoreEl.textContent = String(score);
    }

    if (highScoreEl) {
      const hs = getHighScore();
      if (score > hs) {
        setHighScore(score);
      }
      highScoreEl.textContent = String(Math.max(score, hs));
    }

    if (livesEl) {
      // Clear existing life icons
      while (livesEl.firstChild) {
        livesEl.removeChild(livesEl.firstChild);
      }
      for (let i = 0; i < lives; i++) {
        const span = document.createElement('span');
        span.textContent = '● '; // filled circle as life icon
        span.style.color = RENDER.PACMAN_COLOR;
        livesEl.appendChild(span);
      }
    }

    if (levelEl) {
      levelEl.textContent = `${UI_TEXT.LEVEL_LABEL} ${level}`;
    }
  }

  /**
   * Get the persisted high score from localStorage.
   * @returns {number}
   */
  function getHighScore() {
    try {
      return parseInt(localStorage.getItem(STORAGE.HIGH_SCORE_KEY) || '0', 10);
    } catch {
      return 0;
    }
  }

  /**
   * Persist the high score to localStorage.
   * @param {number} score
   */
  function setHighScore(score) {
    try {
      localStorage.setItem(STORAGE.HIGH_SCORE_KEY, String(score));
    } catch {
      // localStorage may be unavailable
    }
  }

  return {
    init,
    update,
    getHighScore,
    setHighScore,
  };
}

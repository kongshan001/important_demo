/**
 * @fileoverview Scoring system.
 * Manages score, high score, combo tracking, and persistence.
 */

import {
  COMBO_TIMEOUT, MAX_COMBO_MULTIPLIER, HIGH_SCORE_KEY,
} from '../config.js';

/**
 * Create a scoring manager.
 * @param {object} [options]
 * @param {number} [options.comboTimeout]
 * @param {number} [options.maxComboMultiplier]
 * @returns {object} Scoring manager
 */
export function createScoringManager(options = {}) {
  const comboTimeout = options.comboTimeout || COMBO_TIMEOUT;
  const maxComboMultiplier = options.maxComboMultiplier || MAX_COMBO_MULTIPLIER;

  let score = 0;
  let highScore = 0;
  let comboCount = 0;
  let lastHitTime = 0;
  let lastHitType = '';
  let lastMilestone = 0;

  // Load high score from storage
  try {
    if (typeof localStorage !== 'undefined') {
      const stored = parseInt(localStorage.getItem(HIGH_SCORE_KEY), 10);
      if (!isNaN(stored) && stored > 0) {
        highScore = stored;
      }
    }
  } catch (e) { /* noop */ }

  return {
    /**
     * Get current score.
     * @returns {number}
     */
    getScore() {
      return score;
    },

    /**
     * Get high score.
     * @returns {number}
     */
    getHighScore() {
      return highScore;
    },

    /**
     * Get current combo count.
     * @returns {number}
     */
    getComboCount() {
      return comboCount;
    },

    /**
     * Get current combo multiplier.
     * @returns {number}
     */
    getComboMultiplier() {
      if (comboCount <= 1) return 1;
      return Math.min(comboCount, maxComboMultiplier);
    },

    /**
     * Check if combo is active.
     * @returns {boolean}
     */
    isComboActive() {
      return comboCount > 1;
    },

    /**
     * Record a hit on a collision entity and return the score earned.
     * @param {string} entityType - Type of entity hit ('bumper', 'slingshot', 'wall')
     * @param {number} baseScore - Base score from the entity
     * @param {number} currentTime - Current game time in seconds
     * @returns {{ points: number, comboMultiplier: number, isNewCombo: boolean }}
     */
    recordHit(entityType, baseScore, currentTime) {
      let isNewCombo = false;

      // Check combo timeout
      if (currentTime - lastHitTime > comboTimeout) {
        comboCount = 0;
      }

      // Only bumpers and slingshots contribute to combo
      if (entityType === 'bumper' || entityType === 'slingshot') {
        comboCount++;
        if (comboCount > 1) {
          isNewCombo = true;
        }
      }

      lastHitTime = currentTime;
      lastHitType = entityType;

      const comboMultiplier = this.getComboMultiplier();
      const points = baseScore * comboMultiplier;
      score += points;

      // Update high score
      if (score > highScore) {
        highScore = score;
        this.persistHighScore();
      }

      return { points, comboMultiplier, isNewCombo };
    },

    /**
     * Check if a score milestone has been reached.
     * @param {number} milestoneInterval - Interval between milestones
     * @returns {boolean}
     */
    checkMilestone(milestoneInterval) {
      const currentMilestone = Math.floor(score / milestoneInterval);
      if (currentMilestone > lastMilestone && currentMilestone > 0) {
        lastMilestone = currentMilestone;
        return true;
      }
      return false;
    },

    /**
     * Persist high score to localStorage.
     */
    persistHighScore() {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(HIGH_SCORE_KEY, String(highScore));
        }
      } catch (e) { /* noop */ }
    },

    /**
     * Reset scoring for a new game.
     */
    reset() {
      score = 0;
      comboCount = 0;
      lastHitTime = 0;
      lastHitType = '';
      lastMilestone = 0;
    },

    /**
     * Reset combo state (for new ball).
     */
    resetCombo() {
      comboCount = 0;
      lastHitTime = 0;
      lastHitType = '';
    },

    /**
     * Get snapshot.
     * @returns {object}
     */
    getSnapshot() {
      return {
        score,
        highScore,
        comboCount,
        comboMultiplier: this.getComboMultiplier(),
        comboActive: this.isComboActive(),
      };
    },
  };
}

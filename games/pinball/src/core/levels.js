/**
 * @fileoverview Level definitions and level management.
 * Contains level layouts and switching logic.
 */

import { LEVELS, LEVEL_SCORE_THRESHOLDS } from '../config.js';
import { createBumper, createSlingshot, createWall } from './entities.js';

/**
 * Create a level manager.
 * @param {object} [options]
 * @param {Array} [options.levels] - Level definitions array
 * @returns {object} Level manager
 */
export function createLevelManager(options = {}) {
  const levels = options.levels || LEVELS;
  let currentLevelIndex = 0;

  return {
    /**
     * Get current level index (0-based).
     * @returns {number}
     */
    getCurrentLevelIndex() {
      return currentLevelIndex;
    },

    /**
     * Get current level number (1-based, for display).
     * @returns {number}
     */
    getCurrentLevelNumber() {
      return currentLevelIndex + 1;
    },

    /**
     * Get the total number of levels.
     * @returns {number}
     */
    getLevelCount() {
      return levels.length;
    },

    /**
     * Get current level definition.
     * @returns {object}
     */
    getCurrentLevel() {
      return levels[currentLevelIndex];
    },

    /**
     * Get the target score for the current level.
     * @returns {number}
     */
    getTargetScore() {
      const level = levels[currentLevelIndex];
      return level.targetScore;
    },

    /**
     * Check if the score is enough to advance to the next level.
     * @param {number} score
     * @returns {boolean}
     */
    canAdvance(score) {
      if (currentLevelIndex >= levels.length - 1) return false;
      return score >= levels[currentLevelIndex].targetScore;
    },

    /**
     * Advance to the next level.
     * @returns {boolean} True if advanced, false if already at last level
     */
    advance() {
      if (currentLevelIndex >= levels.length - 1) return false;
      currentLevelIndex++;
      return true;
    },

    /**
     * Build collision entities for the current level.
     * @returns {{ bumpers: Array, slingshots: Array, walls: Array }}
     */
    buildEntities() {
      const level = levels[currentLevelIndex];

      const bumpers = level.bumpers.map(b => createBumper(b));
      const slingshots = level.slingshots.map(s => createSlingshot(s));
      const walls = level.walls.map(w => createWall(w));

      return { bumpers, slingshots, walls };
    },

    /**
     * Reset to the first level.
     */
    reset() {
      currentLevelIndex = 0;
    },

    /**
     * Set level directly (for testing or level select).
     * @param {number} index
     */
    setLevel(index) {
      if (index >= 0 && index < levels.length) {
        currentLevelIndex = index;
      }
    },

    /**
     * Get snapshot.
     * @returns {object}
     */
    getSnapshot() {
      return {
        currentLevel: this.getCurrentLevelNumber(),
        totalLevels: levels.length,
        levelName: levels[currentLevelIndex].name,
        targetScore: this.getTargetScore(),
      };
    },
  };
}

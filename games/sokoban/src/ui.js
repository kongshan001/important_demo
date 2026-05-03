/**
 * @fileoverview UI panel manager for Sokoban.
 * Updates the side panel DOM elements to reflect current game state.
 * All updates use DOM API -- no innerHTML.
 */

/**
 * Create a UI manager.
 *
 * @returns {{ update, updateLevelSelect, init }}
 */
export function createUI() {
  let elements = {};

  /**
   * Initialize references to DOM elements.
   */
  function init() {
    elements.levelName = document.getElementById('level-name');
    elements.movesCount = document.getElementById('moves-count');
    elements.bestCount = document.getElementById('best-count');
  }

  /**
   * Update all UI elements from a game snapshot.
   * @param {object} snapshot - Game snapshot from controller.getSnapshot().
   */
  function update(snapshot) {
    if (!snapshot) return;

    if (elements.levelName) {
      elements.levelName.textContent = snapshot.levelName || '';
    }

    if (elements.movesCount) {
      elements.movesCount.textContent = String(snapshot.gameState?.moves ?? 0);
    }

    if (elements.bestCount) {
      elements.bestCount.textContent = snapshot.bestScore !== null ? String(snapshot.bestScore) : '--';
    }
  }

  return {
    init,
    update,
  };
}

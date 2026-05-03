/**
 * @fileoverview UI panel manager for Tic-Tac-Toe.
 * Updates the side panel DOM elements to reflect current game state.
 * Zero innerHTML usage - all DOM updates via textContent and className.
 */

import {
  PLAYER,
  GAME_STATE,
  GAME_MODE,
  UI_TEXT,
} from './config.js';
import { canPerformUndo, getResultMessage } from './core/game.js';

/**
 * Create a UI manager that updates the side panel.
 * @returns {Object} UI manager with update methods.
 */
export function createUIManager() {
  const modeInfoEl = document.getElementById('modeInfo');
  const turnInfoEl = document.getElementById('turnInfo');
  const scoreContentEl = document.getElementById('scoreContent');
  const controlsContentEl = document.getElementById('controlsContent');

  /**
   * Clear all children from an element.
   * @param {HTMLElement} el - Element to clear.
   */
  function clearChildren(el) {
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  /**
   * Create a div element with class and text content.
   * @param {string} className - CSS class name.
   * @param {string} text - Text content.
   * @returns {HTMLElement}
   */
  function createInfoLine(className, text) {
    const div = document.createElement('div');
    div.className = className;
    div.textContent = text;
    return div;
  }

  /**
   * Create a control line element with optional key hint.
   * @param {string} keyHint - Keyboard shortcut text.
   * @param {string} description - Action description.
   * @param {boolean} [disabled=false] - Whether the control is disabled.
   * @returns {HTMLElement}
   */
  function createControlLine(keyHint, description, disabled) {
    const div = document.createElement('div');
    div.className = disabled ? 'control-line disabled' : 'control-line';

    const hint = document.createElement('span');
    hint.className = 'key-hint';
    hint.textContent = keyHint;
    div.appendChild(hint);

    const text = document.createTextNode(' ' + description);
    div.appendChild(text);

    return div;
  }

  /**
   * Create a score row element.
   * @param {string} className - CSS class name for styling.
   * @param {string} label - Player name.
   * @param {number} value - Score value.
   * @returns {HTMLElement}
   */
  function createScoreRow(className, label, value) {
    const div = document.createElement('div');
    div.className = 'score-row ' + className;

    const labelEl = document.createElement('span');
    labelEl.className = 'label';
    labelEl.textContent = label;
    div.appendChild(labelEl);

    const valueEl = document.createElement('span');
    valueEl.className = 'value';
    valueEl.textContent = String(value);
    div.appendChild(valueEl);

    return div;
  }

  /**
   * Update the entire UI panel based on game state.
   * @param {Object} state - Current game state.
   */
  function update(state) {
    updateModeInfo(state);
    updateTurnInfo(state);
    updateScoreBoard(state);
    updateControls(state);
  }

  /**
   * Update the mode information display.
   * @param {Object} state - Current game state.
   */
  function updateModeInfo(state) {
    clearChildren(modeInfoEl);
    if (state.state === GAME_STATE.MODE_SELECT) {
      modeInfoEl.appendChild(createInfoLine('info-line', 'Select game mode'));
    } else if (state.mode === GAME_MODE.PVP) {
      modeInfoEl.appendChild(createInfoLine('info-line highlight', UI_TEXT.MODE_PVP));
    } else if (state.mode === GAME_MODE.AI) {
      modeInfoEl.appendChild(createInfoLine('info-line highlight', UI_TEXT.MODE_AI));
    }
  }

  /**
   * Update the current turn display.
   * @param {Object} state - Current game state.
   */
  function updateTurnInfo(state) {
    clearChildren(turnInfoEl);
    if (state.state === GAME_STATE.MODE_SELECT) return;

    if (state.state === GAME_STATE.AI_THINKING) {
      turnInfoEl.appendChild(createInfoLine('info-line highlight', UI_TEXT.AI_THINKING));
    } else if (state.state === GAME_STATE.GAME_OVER) {
      const msg = getResultDisplay(state);
      turnInfoEl.appendChild(createInfoLine('info-line highlight', msg));
    } else if (state.currentPlayer === PLAYER.X) {
      turnInfoEl.appendChild(createInfoLine('info-line', UI_TEXT.TURN_X));
    } else {
      turnInfoEl.appendChild(createInfoLine('info-line', UI_TEXT.TURN_O));
    }
  }

  /**
   * Update the score board display.
   * @param {Object} state - Current game state.
   */
  function updateScoreBoard(state) {
    clearChildren(scoreContentEl);
    scoreContentEl.appendChild(createScoreRow('player-x', UI_TEXT.SCORE_X, state.scores.x));
    scoreContentEl.appendChild(createScoreRow('player-o', UI_TEXT.SCORE_O, state.scores.o));
    scoreContentEl.appendChild(createScoreRow('draw', UI_TEXT.SCORE_DRAW, state.scores.draw));
  }

  /**
   * Update the controls display based on current state.
   * Only shows relevant and active controls.
   * @param {Object} state - Current game state.
   */
  function updateControls(state) {
    clearChildren(controlsContentEl);

    if (state.state === GAME_STATE.MODE_SELECT) {
      controlsContentEl.appendChild(
        createControlLine('C', 'Clear scores', state.scores.x + state.scores.o + state.scores.draw === 0)
      );
      return;
    }

    if (state.state === GAME_STATE.PLAYING) {
      controlsContentEl.appendChild(createControlLine('R', 'Restart'));
      const undoDisabled = !canPerformUndoDisplay(state);
      controlsContentEl.appendChild(createControlLine('U', 'Undo', undoDisabled));
      controlsContentEl.appendChild(createControlLine('ESC', 'Back to menu'));
    } else if (state.state === GAME_STATE.AI_THINKING) {
      controlsContentEl.appendChild(createControlLine('R', 'Restart'));
      controlsContentEl.appendChild(createControlLine('U', 'Undo', true));
      controlsContentEl.appendChild(createControlLine('ESC', 'Back to menu'));
    } else if (state.state === GAME_STATE.GAME_OVER) {
      controlsContentEl.appendChild(createControlLine('R', 'Restart'));
      controlsContentEl.appendChild(createControlLine('ESC', 'Back to menu'));
    }
  }

  /**
   * Check if undo can be performed (for display purposes).
   * Delegates to game.js canPerformUndo to ensure consistent threshold.
   * @param {Object} state - Game state.
   * @returns {boolean}
   */
  function canPerformUndoDisplay(state) {
    return canPerformUndo(state);
  }

  /**
   * Get result display text.
   * Delegates to game.js getResultMessage to avoid duplication.
   * @param {Object} state - Game state.
   * @returns {string}
   */
  function getResultDisplay(state) {
    return getResultMessage(state);
  }

  return { update };
}

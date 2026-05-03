/**
 * @fileoverview Input manager for Tic-Tac-Toe.
 * Maps mouse/touch clicks and keyboard events to game actions.
 * Translates canvas pixel coordinates to board cell indices.
 */

import {
  CANVAS_PADDING,
  CELL_SIZE,
  BOARD_SIZE,
  KEY_ACTION,
  UI_TEXT,
} from './config.js';

/**
 * Convert canvas pixel coordinates to a board cell index.
 * Returns -1 if the coordinates are outside the board.
 * @param {number} px - X pixel coordinate on canvas.
 * @param {number} py - Y pixel coordinate on canvas.
 * @returns {number} Cell index (0-8) or -1 if invalid.
 */
export function pixelToCellIndex(px, py) {
  const col = Math.floor((px - CANVAS_PADDING) / CELL_SIZE);
  const row = Math.floor((py - CANVAS_PADDING) / CELL_SIZE);

  if (col < 0 || col >= BOARD_SIZE || row < 0 || row >= BOARD_SIZE) {
    return -1;
  }

  return row * BOARD_SIZE + col;
}

/**
 * Map a keyboard event to an action string.
 * @param {KeyboardEvent} event - The keyboard event.
 * @returns {string|null} Action name ('restart', 'undo', 'back', 'clearScore') or null.
 */
export function mapKeyToAction(event) {
  const key = event.key.toLowerCase();
  if (key === KEY_ACTION.RESTART) return 'restart';
  if (key === KEY_ACTION.UNDO) return 'undo';
  if (key === KEY_ACTION.BACK) return 'back';
  if (key === UI_TEXT.KEY_C) return 'clearScore';
  return null;
}

/**
 * Get canvas-relative coordinates from a mouse event.
 * @param {HTMLCanvasElement} canvas - The canvas element.
 * @param {MouseEvent} event - Mouse event.
 * @returns {{ x: number, y: number }} Canvas-relative coordinates.
 */
export function getCanvasCoords(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

/**
 * Create an input manager that binds events and calls handlers.
 * @param {HTMLCanvasElement} canvas - The canvas element.
 * @param {Object} handlers - Callback functions.
 * @param {Function} handlers.onCellClick - Called with cell index on click.
 * @param {Function} handlers.onCellHover - Called with cell index on hover.
 * @param {Function} handlers.onRestart - Called on restart key/click.
 * @param {Function} handlers.onUndo - Called on undo key.
 * @param {Function} handlers.onBack - Called on back key.
 * @param {Function} handlers.onModeSelect - Called with button index on mode select click.
 * @param {Function} handlers.onClearScore - Called on clear score key.
 * @returns {{ destroy: Function }} Object with destroy method to unbind events.
 */
export function createInputManager(canvas, handlers) {
  function handleClick(e) {
    const coords = getCanvasCoords(canvas, e);
    if (handlers.onModeSelect) {
      handlers.onModeSelect(coords.x, coords.y);
    }
    if (handlers.onCellClick) {
      const cellIndex = pixelToCellIndex(coords.x, coords.y);
      if (cellIndex >= 0) {
        handlers.onCellClick(cellIndex);
      }
    }
  }

  function handleMouseMove(e) {
    const coords = getCanvasCoords(canvas, e);
    if (handlers.onCellHover) {
      const cellIndex = pixelToCellIndex(coords.x, coords.y);
      handlers.onCellHover(cellIndex, coords.x, coords.y);
    }
  }

  function handleKeyDown(e) {
    const action = mapKeyToAction(e);
    if (action === 'restart' && handlers.onRestart) handlers.onRestart();
    else if (action === 'undo' && handlers.onUndo) handlers.onUndo();
    else if (action === 'back' && handlers.onBack) handlers.onBack();
    else if (action === 'clearScore' && handlers.onClearScore) handlers.onClearScore();
  }

  function handleTouchStart(e) {
    e.preventDefault();
    if (e.touches.length > 0) {
      const touch = e.touches[0];
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const coords = {
        x: (touch.clientX - rect.left) * scaleX,
        y: (touch.clientY - rect.top) * scaleY,
      };
      if (handlers.onModeSelect) {
        handlers.onModeSelect(coords.x, coords.y);
      }
      if (handlers.onCellClick) {
        const cellIndex = pixelToCellIndex(coords.x, coords.y);
        if (cellIndex >= 0) {
          handlers.onCellClick(cellIndex);
        }
      }
    }
  }

  canvas.addEventListener('click', handleClick);
  canvas.addEventListener('mousemove', handleMouseMove);
  canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
  document.addEventListener('keydown', handleKeyDown);

  return {
    destroy() {
      canvas.removeEventListener('click', handleClick);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('keydown', handleKeyDown);
    },
  };
}

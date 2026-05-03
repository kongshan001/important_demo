import { ACTION, INPUT, RENDER } from './config.js';

/**
 * Create an input manager that handles keyboard and mouse/touch events.
 * @returns {{ init, consumeActions, bindCanvas, destroy }}
 */
export function createInputManager() {
  const actionQueue = [];
  let canvas = null;
  let gridConfig = null; // { rows, cols }
  let mouseHandler = null;
  let touchHandler = null;
  let keyHandler = null;
  let clickHandler = null; // for overlay click to start

  /**
   * Map keyboard events to actions.
   * @param {KeyboardEvent} e
   */
  function handleKey(e) {
    switch (e.code) {
      case INPUT.KEY_HINT:
        actionQueue.push(ACTION.HINT);
        break;
      case INPUT.KEY_SHUFFLE:
        actionQueue.push(ACTION.SHUFFLE);
        break;
      case INPUT.KEY_PAUSE:
        actionQueue.push(ACTION.PAUSE);
        break;
      case INPUT.KEY_RESET:
        actionQueue.push(ACTION.RESET);
        break;
      case INPUT.KEY_START:
        actionQueue.push(ACTION.START);
        break;
    }
  }

  /**
   * Convert canvas pixel coordinates to grid row/col.
   * @param {number} px - pixel x
   * @param {number} py - pixel y
   * @returns {{row:number, col:number} | null}
   */
  function pixelToGrid(px, py) {
    if (!gridConfig) return null;
    const tileSize = RENDER.TILE_SIZE + RENDER.TILE_GAP;
    const offsetX = RENDER.BORDER_PADDING;
    const offsetY = RENDER.BORDER_PADDING;

    const col = Math.floor((px - offsetX) / tileSize);
    const row = Math.floor((py - offsetY) / tileSize);

    if (row < 0 || row >= gridConfig.rows || col < 0 || col >= gridConfig.cols) {
      return null;
    }

    // Check if click is within the tile (not in the gap)
    const tileX = offsetX + col * tileSize;
    const tileY = offsetY + row * tileSize;
    if (px < tileX || px >= tileX + RENDER.TILE_SIZE) return null;
    if (py < tileY || py >= tileY + RENDER.TILE_SIZE) return null;

    return { row, col };
  }

  /**
   * Handle mouse click on canvas.
   * @param {MouseEvent} e
   */
  function handleMouse(e) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const px = (e.clientX - rect.left) * scaleX;
    const py = (e.clientY - rect.top) * scaleY;
    const gridPos = pixelToGrid(px, py);
    if (gridPos) {
      actionQueue.push({ type: ACTION.SELECT_TILE, ...gridPos });
    }
  }

  /**
   * Handle touch on canvas.
   * @param {TouchEvent} e
   */
  function handleTouch(e) {
    e.preventDefault();
    if (!canvas || e.touches.length === 0) return;
    const touch = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const px = (touch.clientX - rect.left) * scaleX;
    const py = (touch.clientY - rect.top) * scaleY;
    const gridPos = pixelToGrid(px, py);
    if (gridPos) {
      actionQueue.push({ type: ACTION.SELECT_TILE, ...gridPos });
    }
  }

  /**
   * Initialize keyboard listeners.
   */
  function init() {
    keyHandler = handleKey;
    document.addEventListener('keydown', keyHandler);
  }

  /**
   * Bind canvas for mouse/touch events.
   * @param {HTMLCanvasElement} canvasEl
   * @param {{ rows: number, cols: number }} config
   */
  function bindCanvas(canvasEl, config) {
    canvas = canvasEl;
    gridConfig = config;

    mouseHandler = handleMouse;
    touchHandler = handleTouch;

    canvas.addEventListener('click', mouseHandler);
    canvas.addEventListener('touchstart', touchHandler, { passive: false });
  }

  /**
   * Consume and return all pending actions, clearing the queue.
   * @returns {array} list of action objects
   */
  function consumeActions() {
    const actions = [...actionQueue];
    actionQueue.length = 0;
    return actions;
  }

  /**
   * Clean up event listeners.
   */
  function destroy() {
    if (keyHandler) {
      document.removeEventListener('keydown', keyHandler);
    }
    if (canvas && mouseHandler) {
      canvas.removeEventListener('click', mouseHandler);
    }
    if (canvas && touchHandler) {
      canvas.removeEventListener('touchstart', touchHandler);
    }
  }

  return {
    init,
    bindCanvas,
    consumeActions,
    destroy,
  };
}

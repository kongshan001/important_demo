/**
 * @fileoverview Canvas renderer for Tic-Tac-Toe.
 * Draws the board, markers, win lines, particles, and UI overlays.
 * All rendering logic is centralized here.
 */

import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  CANVAS_PADDING,
  BOARD_SIZE,
  CELL_SIZE,
  HALF_CELL,
  GRID_LINE_WIDTH,
  GRID_LINE_COLOR,
  MARKER_X_COLOR,
  MARKER_O_COLOR,
  MARKER_LINE_WIDTH,
  MARKER_PADDING,
  MARKER_FONT_SIZE,
  WIN_LINE_COLOR,
  WIN_LINE_WIDTH,
  WIN_LINE_GLOW_COLOR,
  WIN_LINE_GLOW_BLUR,
  WIN_LINE_PULSE_SPEED,
  MARKER_ANIM_DURATION,
  OVERLAY_BG_COLOR,
  RESULT_TEXT_COLOR,
  RESULT_FONT_SIZE,
  RESULT_SUB_FONT_SIZE,
  RESULT_SUB_COLOR,
  MODE_BTN_WIDTH,
  MODE_BTN_HEIGHT,
  MODE_BTN_GAP,
  MODE_BTN_BORDER_RADIUS,
  MODE_BTN_TEXT_COLOR,
  MODE_BTN_BG_COLOR,
  MODE_BTN_HOVER_BG,
  MODE_BTN_BORDER_COLOR,
  BG_COLOR,
  CELL_HOVER_COLOR,
  PLAYER,
  GAME_STATE,
  UI_TEXT,
  MODE_BTN_LINE_WIDTH,
  MODE_BTN_FONT_FAMILY,
  OVERLAY_RESULT_FONT_FAMILY,
  OVERLAY_SUB_FONT_FAMILY,
  RESULT_TEXT_Y_OFFSET,
  RESULT_SUB_Y_OFFSET,
} from './config.js';
import { getResultMessage } from './core/game.js';

/**
 * Create a renderer instance bound to a canvas element.
 * @param {HTMLCanvasElement} canvas - The canvas element to render on.
 * @returns {Object} Renderer object with draw methods.
 */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  let hoveredCell = -1;

  /**
   * Set the currently hovered cell index.
   * @param {number} index - Cell index or -1 for none.
   */
  function setHoveredCell(index) {
    hoveredCell = index;
  }

  /**
   * Clear the canvas with background color.
   */
  function clear() {
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  /**
   * Draw the grid lines.
   */
  function drawGrid() {
    ctx.strokeStyle = GRID_LINE_COLOR;
    ctx.lineWidth = GRID_LINE_WIDTH;
    ctx.lineCap = 'round';

    for (let i = 1; i < BOARD_SIZE; i++) {
      const offset = CANVAS_PADDING + i * CELL_SIZE;
      // Vertical line
      ctx.beginPath();
      ctx.moveTo(offset, CANVAS_PADDING);
      ctx.lineTo(offset, CANVAS_HEIGHT - CANVAS_PADDING);
      ctx.stroke();
      // Horizontal line
      ctx.beginPath();
      ctx.moveTo(CANVAS_PADDING, offset);
      ctx.lineTo(CANVAS_WIDTH - CANVAS_PADDING, offset);
      ctx.stroke();
    }
  }

  /**
   * Draw an X marker at the given cell.
   * @param {number} row - Row index.
   * @param {number} col - Column index.
   * @param {number} progress - Animation progress (0-1).
   */
  function drawX(row, col, progress) {
    const cx = CANVAS_PADDING + col * CELL_SIZE + HALF_CELL;
    const cy = CANVAS_PADDING + row * CELL_SIZE + HALF_CELL;
    const size = (HALF_CELL - MARKER_PADDING) * Math.min(progress, 1);

    ctx.strokeStyle = MARKER_X_COLOR;
    ctx.lineWidth = MARKER_LINE_WIDTH;
    ctx.lineCap = 'round';

    ctx.beginPath();
    ctx.moveTo(cx - size, cy - size);
    ctx.lineTo(cx + size, cy + size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + size, cy - size);
    ctx.lineTo(cx - size, cy + size);
    ctx.stroke();
  }

  /**
   * Draw an O marker at the given cell.
   * @param {number} row - Row index.
   * @param {number} col - Column index.
   * @param {number} progress - Animation progress (0-1).
   */
  function drawO(row, col, progress) {
    const cx = CANVAS_PADDING + col * CELL_SIZE + HALF_CELL;
    const cy = CANVAS_PADDING + row * CELL_SIZE + HALF_CELL;
    const radius = (HALF_CELL - MARKER_PADDING) * Math.min(progress, 1);

    ctx.strokeStyle = MARKER_O_COLOR;
    ctx.lineWidth = MARKER_LINE_WIDTH;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(radius, 0), 0, Math.PI * 2 * Math.min(progress, 1));
    ctx.stroke();
  }

  /**
   * Draw all markers on the board with animation.
   * @param {Array<string|null>} board - Current board state.
   * @param {Object} animatingCells - Map of cell index to animation start time.
   * @param {number} now - Current timestamp.
   */
  function drawMarkers(board, animatingCells, now) {
    for (let i = 0; i < board.length; i++) {
      if (board[i] === null) continue;
      const row = Math.floor(i / BOARD_SIZE);
      const col = i % BOARD_SIZE;

      let progress = 1;
      if (animatingCells[i]) {
        const elapsed = now - animatingCells[i].startTime;
        progress = Math.min(elapsed / MARKER_ANIM_DURATION, 1);
      }

      if (board[i] === PLAYER.X) {
        drawX(row, col, progress);
      } else if (board[i] === PLAYER.O) {
        drawO(row, col, progress);
      }
    }
  }

  /**
   * Draw cell hover highlight.
   * @param {Array<string|null>} board - Current board state.
   */
  function drawHover(board) {
    if (hoveredCell < 0 || board[hoveredCell] !== null) return;
    const row = Math.floor(hoveredCell / BOARD_SIZE);
    const col = hoveredCell % BOARD_SIZE;
    const x = CANVAS_PADDING + col * CELL_SIZE;
    const y = CANVAS_PADDING + row * CELL_SIZE;

    ctx.fillStyle = CELL_HOVER_COLOR;
    ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
  }

  /**
   * Draw the winning line with glow effect.
   * @param {Array<number>|null} winLine - Winning cell indices.
   * @param {number} progress - Animation progress (0-1).
   * @param {number} pulseTime - Pulse animation time value.
   */
  function drawWinLine(winLine, progress, pulseTime) {
    if (!winLine) return;

    const startRow = Math.floor(winLine[0] / BOARD_SIZE);
    const startCol = winLine[0] % BOARD_SIZE;
    const endRow = Math.floor(winLine[2] / BOARD_SIZE);
    const endCol = winLine[2] % BOARD_SIZE;

    const x1 = CANVAS_PADDING + startCol * CELL_SIZE + HALF_CELL;
    const y1 = CANVAS_PADDING + startRow * CELL_SIZE + HALF_CELL;
    const x2 = CANVAS_PADDING + endCol * CELL_SIZE + HALF_CELL;
    const y2 = CANVAS_PADDING + endRow * CELL_SIZE + HALF_CELL;

    const currentX2 = x1 + (x2 - x1) * Math.min(progress, 1);
    const currentY2 = y1 + (y2 - y1) * Math.min(progress, 1);

    // Glow
    const pulseAlpha = 0.3 + 0.2 * Math.sin(pulseTime * WIN_LINE_PULSE_SPEED * 60);
    ctx.save();
    ctx.shadowColor = WIN_LINE_GLOW_COLOR;
    ctx.shadowBlur = WIN_LINE_GLOW_BLUR;
    ctx.strokeStyle = WIN_LINE_COLOR;
    ctx.globalAlpha = pulseAlpha + 0.5;
    ctx.lineWidth = WIN_LINE_WIDTH;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(currentX2, currentY2);
    ctx.stroke();
    ctx.restore();

    // Solid line
    ctx.strokeStyle = WIN_LINE_COLOR;
    ctx.lineWidth = WIN_LINE_WIDTH;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(currentX2, currentY2);
    ctx.stroke();
  }

  /**
   * Draw particles.
   * @param {Array<Object>} particles - Array of particle objects.
   */
  function drawParticles(particles) {
    for (const p of particles) {
      if (!p.active) continue;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * Draw the mode selection screen.
   * @param {number} hoveredBtn - Index of hovered button (0 or 1) or -1.
   */
  function drawModeSelect(hoveredBtn) {
    clear();
    const totalHeight = 2 * MODE_BTN_HEIGHT + MODE_BTN_GAP;
    const startY = (CANVAS_HEIGHT - totalHeight) / 2;

    const buttons = [
      { y: startY, label: UI_TEXT.MODE_PVP, idx: 0 },
      { y: startY + MODE_BTN_HEIGHT + MODE_BTN_GAP, label: UI_TEXT.MODE_AI, idx: 1 },
    ];

    for (const btn of buttons) {
      const bx = (CANVAS_WIDTH - MODE_BTN_WIDTH) / 2;
      const isHovered = hoveredBtn === btn.idx;

      ctx.fillStyle = isHovered ? MODE_BTN_HOVER_BG : MODE_BTN_BG_COLOR;
      ctx.strokeStyle = MODE_BTN_BORDER_COLOR;
      ctx.lineWidth = MODE_BTN_LINE_WIDTH;

      drawRoundRect(ctx, bx, btn.y, MODE_BTN_WIDTH, MODE_BTN_HEIGHT, MODE_BTN_BORDER_RADIUS);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = MODE_BTN_TEXT_COLOR;
      ctx.font = `bold ${MARKER_FONT_SIZE + 4}px ${MODE_BTN_FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(btn.label, CANVAS_WIDTH / 2, btn.y + MODE_BTN_HEIGHT / 2);
    }
  }

  /**
   * Draw the game over overlay.
   * @param {string} message - Result message.
   */
  function drawGameOverOverlay(message) {
    ctx.fillStyle = OVERLAY_BG_COLOR;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.fillStyle = RESULT_TEXT_COLOR;
    ctx.font = `bold ${RESULT_FONT_SIZE}px ${OVERLAY_RESULT_FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(message, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + RESULT_TEXT_Y_OFFSET);

    ctx.fillStyle = RESULT_SUB_COLOR;
    ctx.font = `${RESULT_SUB_FONT_SIZE}px ${OVERLAY_SUB_FONT_FAMILY}`;
    ctx.fillText(UI_TEXT.CLICK_TO_RESTART, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + RESULT_SUB_Y_OFFSET);
    ctx.fillText(UI_TEXT.PRESS_ESC_HINT, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + RESULT_SUB_Y_OFFSET + RESULT_SUB_FONT_SIZE + 6);
  }

  /**
   * Render the full game frame.
   * @param {Object} state - Current game state.
   * @param {number} now - Current timestamp.
   * @param {number} pulseTime - Pulse animation time value.
   * @param {number} hoveredBtn - Hovered button for mode select (-1, 0, or 1).
   */
  function render(state, now, pulseTime, hoveredBtn) {
    if (state.state === GAME_STATE.MODE_SELECT) {
      drawModeSelect(hoveredBtn);
      return;
    }

    clear();
    drawGrid();
    drawHover(state.board);
    drawMarkers(state.board, state.animatingCells, now);

    if (state.winLine) {
      drawWinLine(state.winLine, state.winLineAnimProgress, pulseTime);
    }

    drawParticles(state.particles);

    if (state.state === GAME_STATE.GAME_OVER && state.winLineAnimProgress >= 1) {
      drawGameOverOverlay(getResultMessage(state));
    }
  }

  /**
   * Get the button index at the given canvas coordinates during mode select.
   * @param {number} mx - Mouse X position.
   * @param {number} my - Mouse Y position.
   * @returns {number} Button index (0 or 1) or -1.
   */
  function getModeButtonAt(mx, my) {
    const totalHeight = 2 * MODE_BTN_HEIGHT + MODE_BTN_GAP;
    const startY = (CANVAS_HEIGHT - totalHeight) / 2;
    const bx = (CANVAS_WIDTH - MODE_BTN_WIDTH) / 2;

    for (let i = 0; i < 2; i++) {
      const by = startY + i * (MODE_BTN_HEIGHT + MODE_BTN_GAP);
      if (mx >= bx && mx <= bx + MODE_BTN_WIDTH && my >= by && my <= by + MODE_BTN_HEIGHT) {
        return i;
      }
    }
    return -1;
  }

  return {
    clear,
    drawGrid,
    drawMarkers,
    drawWinLine,
    drawParticles,
    drawModeSelect,
    drawGameOverOverlay,
    render,
    setHoveredCell,
    getModeButtonAt,
  };
}

/**
 * Draw a rounded rectangle.
 * @param {CanvasRenderingContext2D} ctx - Canvas context.
 * @param {number} x - X position.
 * @param {number} y - Y position.
 * @param {number} w - Width.
 * @param {number} h - Height.
 * @param {number} r - Border radius.
 */
function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

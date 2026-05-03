/**
 * @fileoverview UI panel renderer for next piece preview and score display.
 * Uses a separate canvas for the next-piece preview and DOM elements for scores.
 */

import { PREVIEW_CELL_SIZE, PREVIEW_CANVAS_SIZE, PIECE_COLORS } from './config.js';
import { getMatrix } from './core/tetromino.js';

/**
 * Create a UI manager for the side panel.
 * @param {HTMLCanvasElement} nextCanvas - Canvas for next piece preview
 * @returns {{ update: (snapshot: object) => void }}
 */
export function createUI(nextCanvas) {
  const ctx = nextCanvas.getContext('2d');

  // Cache DOM elements
  const scoreEl = typeof document !== 'undefined' ? document.getElementById('score-value') : null;
  const levelEl = typeof document !== 'undefined' ? document.getElementById('level-value') : null;
  const linesEl = typeof document !== 'undefined' ? document.getElementById('lines-value') : null;
  const highScoreEl = typeof document !== 'undefined' ? document.getElementById('high-score-value') : null;

  /**
   * Draw the next piece preview.
   * @param {object} nextPiece - { type, matrix, color } of the next piece
   */
  function drawNextPiece(nextPiece) {
    ctx.fillStyle = '#0d0d1a';
    ctx.fillRect(0, 0, PREVIEW_CANVAS_SIZE, PREVIEW_CANVAS_SIZE);

    if (!nextPiece) return;

    const matrix = nextPiece.matrix;
    const size = matrix.length;
    const cellSize = PREVIEW_CELL_SIZE;
    const totalW = size * cellSize;
    const totalH = size * cellSize;
    const offsetX = (PREVIEW_CANVAS_SIZE - totalW) / 2;
    const offsetY = (PREVIEW_CANVAS_SIZE - totalH) / 2;

    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        if (matrix[row][col]) {
          const px = offsetX + col * cellSize;
          const py = offsetY + row * cellSize;

          ctx.fillStyle = nextPiece.color;
          ctx.fillRect(px + 1, py + 1, cellSize - 2, cellSize - 2);

          // Highlight
          ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
          ctx.fillRect(px + 1, py + 1, cellSize - 2, 2);

          // Shadow
          ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
          ctx.fillRect(px + 1, py + cellSize - 3, cellSize - 2, 2);
        }
      }
    }
  }

  /**
   * Update UI elements with current game state.
   * @param {object} snapshot
   */
  function update(snapshot) {
    drawNextPiece(snapshot.nextPiece);

    if (scoreEl) scoreEl.textContent = snapshot.score;
    if (levelEl) levelEl.textContent = snapshot.level;
    if (linesEl) linesEl.textContent = snapshot.totalLinesCleared;
    if (highScoreEl) highScoreEl.textContent = snapshot.highScore;
  }

  return {
    update,
    drawNextPiece,
  };
}

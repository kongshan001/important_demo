/**
 * @fileoverview Canvas renderer for the Tetris playfield, pieces, and effects.
 * Handles drawing the grid, locked blocks, active piece, ghost piece, and particles.
 */

import {
  COLS, ROWS, HIDDEN_ROWS, CELL_SIZE,
  PIECE_COLORS, GHOST_OPACITY, GRID_COLOR,
  BG_COLOR, LOCKED_BORDER_COLOR, GameState,
} from './config.js';

/**
 * Create a renderer for the Tetris game.
 * @param {HTMLCanvasElement} canvas - The game canvas element
 * @returns {{ render: (snapshot: object, particles?: object[]) => void, clear: () => void }}
 */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  /**
   * Clear the canvas.
   */
  function clear() {
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  /**
   * Draw the grid lines.
   */
  function drawGrid() {
    ctx.strokeStyle = GRID_COLOR;
    ctx.lineWidth = 0.5;

    // Vertical lines
    for (let col = 0; col <= COLS; col++) {
      ctx.beginPath();
      ctx.moveTo(col * CELL_SIZE, 0);
      ctx.lineTo(col * CELL_SIZE, ROWS * CELL_SIZE);
      ctx.stroke();
    }

    // Horizontal lines
    for (let row = 0; row <= ROWS; row++) {
      ctx.beginPath();
      ctx.moveTo(0, row * CELL_SIZE);
      ctx.lineTo(COLS * CELL_SIZE, row * CELL_SIZE);
      ctx.stroke();
    }
  }

  /**
   * Draw a single cell with a given color.
   * @param {number} x - Column index
   * @param {number} y - Row index
   * @param {string} color - Fill color
   * @param {number} [opacity=1] - Opacity
   */
  function drawCell(x, y, color, opacity = 1) {
    const px = x * CELL_SIZE;
    const py = y * CELL_SIZE;

    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    ctx.fillRect(px + 1, py + 1, CELL_SIZE - 2, CELL_SIZE - 2);

    // Highlight (top-left bevel)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fillRect(px + 1, py + 1, CELL_SIZE - 2, 2);
    ctx.fillRect(px + 1, py + 1, 2, CELL_SIZE - 2);

    // Shadow (bottom-right bevel)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(px + 1, py + CELL_SIZE - 3, CELL_SIZE - 2, 2);
    ctx.fillRect(px + CELL_SIZE - 3, py + 1, 2, CELL_SIZE - 2);

    ctx.globalAlpha = 1;
  }

  /**
   * Draw locked blocks on the playfield.
   * @param {(string|null)[][]} playfield
   */
  function drawPlayfield(playfield) {
    for (let row = HIDDEN_ROWS; row < playfield.length; row++) {
      for (let col = 0; col < playfield[row].length; col++) {
        if (playfield[row][col]) {
          const color = PIECE_COLORS[playfield[row][col]] || '#888888';
          drawCell(col, row - HIDDEN_ROWS, color);
        }
      }
    }
  }

  /**
   * Draw the active piece.
   * @param {object} piece
   */
  function drawPiece(piece) {
    if (!piece) return;
    for (let row = 0; row < piece.matrix.length; row++) {
      for (let col = 0; col < piece.matrix[row].length; col++) {
        if (piece.matrix[row][col]) {
          const boardY = piece.y + row - HIDDEN_ROWS;
          if (boardY >= 0) {
            drawCell(piece.x + col, boardY, piece.color);
          }
        }
      }
    }
  }

  /**
   * Draw the ghost piece (landing preview).
   * @param {object} piece
   * @param {number} ghostY
   */
  function drawGhostPiece(piece, ghostY) {
    if (!piece) return;
    for (let row = 0; row < piece.matrix.length; row++) {
      for (let col = 0; col < piece.matrix[row].length; col++) {
        if (piece.matrix[row][col]) {
          const boardY = ghostY + row - HIDDEN_ROWS;
          if (boardY >= 0) {
            drawCell(piece.x + col, boardY, piece.color, GHOST_OPACITY);
          }
        }
      }
    }
  }

  /**
   * Draw particles.
   * @param {object[]} particles
   */
  function drawParticles(particles) {
    for (const p of particles) {
      ctx.globalAlpha = p.getOpacity();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y - HIDDEN_ROWS * CELL_SIZE, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Draw overlay text (for start, pause, game over screens).
   * @param {string} text
   * @param {string} [subtext]
   */
  function drawOverlay(text, subtext) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 - 15);

    if (subtext) {
      ctx.font = '14px "Courier New", monospace';
      ctx.fillStyle = '#aaaadd';
      ctx.fillText(subtext, canvas.width / 2, canvas.height / 2 + 20);
    }
  }

  /**
   * Render a complete frame.
   * @param {object} snapshot - Game state snapshot
   * @param {object[]} [particles=[]] - Active particles
   */
  function render(snapshot, particles = []) {
    clear();
    drawGrid();
    drawPlayfield(snapshot.playfield);

    if (snapshot.currentPiece) {
      drawGhostPiece(snapshot.currentPiece, snapshot.ghostY);
      drawPiece(snapshot.currentPiece);
    }

    drawParticles(particles);

    // Draw overlays based on state
    if (snapshot.state === GameState.WAITING) {
      drawOverlay('TETRIS', 'Press ENTER to start');
    } else if (snapshot.state === GameState.PAUSED) {
      drawOverlay('PAUSED', 'Press P to resume');
    } else if (snapshot.state === GameState.GAME_OVER) {
      drawOverlay('GAME OVER', `Score: ${snapshot.score}`);
    }
  }

  return {
    render,
    clear,
    drawGrid,
    drawCell,
    drawPlayfield,
    drawPiece,
    drawGhostPiece,
    drawParticles,
    drawOverlay,
  };
}

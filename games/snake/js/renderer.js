/**
 * Canvas Renderer Module
 *
 * Factory function that creates a renderer object for drawing the game.
 * All colors reference the THEME constant from config -- no hardcoded values.
 *
 * @module renderer
 */

'use strict';

import { CELL_SIZE, COLS, ROWS, CANVAS_WIDTH, CANVAS_HEIGHT, THEME } from './config.js';

/**
 * Create a renderer bound to a canvas element.
 *
 * @param {HTMLCanvasElement} canvas - The canvas element to render on.
 * @returns {{
 *   drawBackground: () => void,
 *   drawSnake: (segments: {x: number, y: number}[], direction: string) => void,
 *   drawFood: (food: {x: number, y: number}) => void,
 *   render: (segments: {x: number, y: number}[], direction: string, food: {x: number, y: number}) => void
 * }}
 */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  /**
   * Draw a rounded rectangle path (does not fill -- caller must ctx.fill()).
   */
  function drawRoundRect(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  /**
   * Clear the canvas and draw the grid background.
   */
  function drawBackground() {
    ctx.fillStyle = THEME.background;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.strokeStyle = THEME.gridLine;
    ctx.lineWidth = 0.5;
    for (let x = 0; x <= COLS; x++) {
      ctx.beginPath();
      ctx.moveTo(x * CELL_SIZE, 0);
      ctx.lineTo(x * CELL_SIZE, CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= ROWS; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * CELL_SIZE);
      ctx.lineTo(CANVAS_WIDTH, y * CELL_SIZE);
      ctx.stroke();
    }
  }

  /**
   * Draw eyes on the snake head facing the current direction.
   */
  function drawEyes(head, direction) {
    const cx = head.x * CELL_SIZE + CELL_SIZE / 2;
    const cy = head.y * CELL_SIZE + CELL_SIZE / 2;
    const eyeSize = 2.5;
    const eyeOffset = 4;

    ctx.fillStyle = THEME.eye;

    let e1x, e1y, e2x, e2y;

    switch (direction) {
      case 'UP':
        e1x = cx - eyeOffset; e1y = cy - eyeOffset + 2;
        e2x = cx + eyeOffset; e2y = cy - eyeOffset + 2;
        break;
      case 'DOWN':
        e1x = cx - eyeOffset; e1y = cy + eyeOffset - 2;
        e2x = cx + eyeOffset; e2y = cy + eyeOffset - 2;
        break;
      case 'LEFT':
        e1x = cx - eyeOffset + 2; e1y = cy - eyeOffset;
        e2x = cx - eyeOffset + 2; e2y = cy + eyeOffset;
        break;
      case 'RIGHT':
      default:
        e1x = cx + eyeOffset - 2; e1y = cy - eyeOffset;
        e2x = cx + eyeOffset - 2; e2y = cy + eyeOffset;
        break;
    }

    ctx.beginPath();
    ctx.arc(e1x, e1y, eyeSize, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(e2x, e2y, eyeSize, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Draw the snake on the canvas.
   *
   * @param {{x: number, y: number}[]} segments - Snake segments with head at index 0.
   * @param {string} direction - Current direction key.
   */
  function drawSnake(segments, direction) {
    for (let i = segments.length - 1; i >= 0; i--) {
      const seg = segments[i];
      const x = seg.x * CELL_SIZE;
      const y = seg.y * CELL_SIZE;
      const padding = 1;
      const radius = 3;

      if (i === 0) {
        ctx.fillStyle = THEME.snakeHead;
      } else {
        ctx.fillStyle = THEME.snakeBody(i, segments.length);
      }

      drawRoundRect(x + padding, y + padding, CELL_SIZE - padding * 2, CELL_SIZE - padding * 2, radius);
      ctx.fill();
    }

    // Draw eyes on the head
    if (segments.length > 0) {
      drawEyes(segments[0], direction);
    }
  }

  /**
   * Draw the food item as a circle with glow effect.
   *
   * @param {{x: number, y: number}} foodPos - Food grid coordinates.
   */
  function drawFood(foodPos) {
    const cx = foodPos.x * CELL_SIZE + CELL_SIZE / 2;
    const cy = foodPos.y * CELL_SIZE + CELL_SIZE / 2;
    const radius = (CELL_SIZE / 2) - 2;

    ctx.save();
    ctx.shadowColor = THEME.foodGlow;
    ctx.shadowBlur = 8;

    ctx.fillStyle = THEME.food;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    ctx.fillStyle = THEME.foodHighlight;
    ctx.beginPath();
    ctx.arc(cx - 2, cy - 2, radius * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Render one complete frame.
   *
   * @param {{x: number, y: number}[]} segments - Snake segments.
   * @param {string} direction - Current direction key.
   * @param {{x: number, y: number}} foodPos - Food coordinates.
   */
  function render(segments, direction, foodPos) {
    drawBackground();
    drawFood(foodPos);
    drawSnake(segments, direction);
  }

  return {
    drawBackground,
    drawSnake,
    drawFood,
    render,
  };
}

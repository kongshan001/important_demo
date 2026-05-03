/**
 * renderer.js - Canvas 2D rendering
 *
 * All drawing code lives here so the game logic stays pure.
 * Render order (back to front): background -> bricks -> powerups ->
 * balls -> paddle -> particles -> UI
 */

import { COLOR, CANVAS_WIDTH, CANVAS_HEIGHT, INITIAL_LIVES } from './config.js';

export class Renderer {
  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  constructor(ctx) {
    this.ctx = ctx;
  }

  /** Clear and fill background. */
  drawBackground() {
    const { ctx } = this;
    ctx.fillStyle = COLOR.bg;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  /** Draw all living bricks. */
  drawBricks(bricks) {
    const { ctx } = this;
    for (const b of bricks) {
      if (!b.alive) continue;
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, b.y, b.width, b.height);

      // Subtle highlight on top edge
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(b.x, b.y, b.width, 2);
    }
  }

  /** Draw a single ball. */
  drawBall(ball) {
    if (!ball.active) return;
    const { ctx } = this;

    // Glow
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius + 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();

    // Ball
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = ball.color;
    ctx.fill();
  }

  /** Draw the paddle. */
  drawPaddle(paddle) {
    const { ctx } = this;

    // Shadow glow
    ctx.fillStyle = 'rgba(80,120,255,0.2)';
    ctx.fillRect(paddle.left - 4, paddle.top - 2, paddle.width + 8, paddle.height + 4);

    // Main body
    ctx.fillStyle = paddle.color;
    const r = 4; // border radius
    this._roundRect(paddle.left, paddle.top, paddle.width, paddle.height, r);
    ctx.fill();

    // Highlight
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(paddle.left + 2, paddle.top, paddle.width - 4, 2);
  }

  /** Draw powerups. */
  drawPowerups(powerups) {
    const { ctx } = this;
    for (const p of powerups) {
      if (!p.active) continue;
      ctx.fillStyle = p.color;
      const r = 3;
      this._roundRect(p.left, p.top, p.width, p.height, r);
      ctx.fill();

      // Label
      ctx.fillStyle = '#000';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = p.type === 'widen' ? 'W' : p.type === 'multiball' ? 'M' : 'S';
      ctx.fillText(label, p.x, p.y);
    }
  }

  /** Draw particles. */
  drawParticles(particles) {
    const { ctx } = this;
    for (const p of particles) {
      if (!p.alive) continue;
      ctx.globalAlpha = p.opacity;
      ctx.fillStyle = p.color;
      const size = 3 * p.opacity + 1;
      ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
  }

  /** Draw HUD: score, lives, level name. */
  drawHUD(score, lives, levelName, combo) {
    const { ctx } = this;
    ctx.fillStyle = COLOR.ui;
    ctx.font = '16px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Score: ${score}`, 12, 24);

    ctx.textAlign = 'center';
    ctx.fillText(levelName, CANVAS_WIDTH / 2, 24);

    // Lives as small hearts/dots
    ctx.textAlign = 'right';
    ctx.fillStyle = COLOR.lives;
    ctx.fillText('♥'.repeat(lives), CANVAS_WIDTH - 12, 24);

    // Combo indicator
    if (combo > 1) {
      ctx.fillStyle = COLOR.score;
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`Combo x${combo}`, 12, 46);
    }
  }

  // ── Utility ───────────────────────────────────────────

  /** Draw a rounded rectangle path (does NOT fill/stroke). */
  _roundRect(x, y, w, h, r) {
    const { ctx } = this;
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
}

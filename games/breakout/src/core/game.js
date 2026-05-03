/**
 * game.js - Game class: main loop, state orchestration
 *
 * Owns all subsystems and wires them together each frame.
 * The update/render split keeps logic testable.
 */

import { Ball, createBallAbovePaddle } from './ball.js';
import { Paddle } from './paddle.js';
import { Brick, generateBricks } from './brick.js';
import { reflectBallWalls, reflectBallPaddle, ballBrickCollision } from './collision.js';
import { ParticleSystem, createExplosion } from './particle.js';
import { Powerup, maybeDropPowerup, powerupHitsPaddle, powerupOffScreen, applyPowerup, PowerupType } from './powerup.js';
import { Renderer } from '../renderer.js';
import { GameState, States } from '../state.js';
import { InputManager } from '../input.js';
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  INITIAL_LIVES,
  LEVELS,
  PADDLE_WIDEN_DURATION,
  BALL_SLOW_DURATION,
  COMBO_TIMEOUT,
  COMBO_BONUS_FACTOR,
  BRICK_SCORES,
} from '../config.js';

export class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {HTMLElement} overlay
   */
  constructor(canvas, overlay) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.overlay = overlay;

    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;

    this.state = new GameState();
    this.input = new InputManager(canvas);
    this.renderer = new Renderer(this.ctx);
    this.particleSystem = new ParticleSystem();

    // Game data
    this.score = 0;
    this.lives = INITIAL_LIVES;
    this.levelIndex = 0;
    this.combo = 0;
    this.lastComboTime = 0;
    this.highScore = this._loadHighScore();

    // Active entities
    /** @type {Ball[]} */
    this.balls = [];
    this.paddle = null;
    /** @type {Brick[]} */
    this.bricks = [];
    /** @type {Powerup[]} */
    this.powerups = [];

    // Timed powerup effects
    this._widenTimer = 0;
    this._slowTimer = 0;
    this._lastTimestamp = null;

    // Callbacks for powerup application
    this._powerupCallbacks = {
      onWiden: (duration) => { this._widenTimer = duration; },
      onSlow: (duration) => { this._slowTimer = duration; },
      onMultiball: () => {},
    };

    // RAF handle
    this._rafId = null;

    // Initialize first level layout (but don't start playing)
    this._loadLevel(0);

    // Show ready overlay
    this._updateOverlay();
  }

  // ── Public API ────────────────────────────────────────

  start() {
    this._rafId = requestAnimationFrame((t) => this._loop(t));
  }

  destroy() {
    if (this._rafId) cancelAnimationFrame(this._rafId);
    this.input.destroy();
  }

  // ── Main loop ─────────────────────────────────────────

  _loop(timestamp) {
    const delta = this._lastTimestamp !== null ? timestamp - this._lastTimestamp : 16.67;
    this._lastTimestamp = timestamp;
    this._update(delta);
    this._render();
    this.input.endFrame();
    this._rafId = requestAnimationFrame((t) => this._loop(t));
  }

  // ── Update ────────────────────────────────────────────

  _update(delta) {
    // State transitions from input
    if (this.input.consumeAction()) {
      if (this.state.isReady || this.state.isGameOver || this.state.isWin) {
        if (this.state.isGameOver || this.state.isWin) {
          this._restart();
        }
        this.state.transition(States.PLAYING);
        this._updateOverlay();
      }
    }

    if (this.input.consumePause()) {
      if (this.state.isPlaying) {
        this.state.transition(States.PAUSED);
        this._updateOverlay();
      } else if (this.state.isPaused) {
        this.state.transition(States.PLAYING);
        this._updateOverlay();
      }
    }

    if (!this.state.isPlaying) return;

    // ── Paddle input ────────────────────────────────────
    if (this.input.pointerX !== null) {
      this.paddle.moveTo(this.input.pointerX, CANVAS_WIDTH);
    }
    if (this.input.left) this.paddle.moveBy(-this.paddle.speed, CANVAS_WIDTH);
    if (this.input.right) this.paddle.moveBy(this.paddle.speed, CANVAS_WIDTH);

    // ── Powerup timers ──────────────────────────────────
    if (this._widenTimer > 0) {
      this._widenTimer -= delta;
      if (this._widenTimer <= 0) {
        this.paddle.resetWidth();
        this._widenTimer = 0;
      }
    }
    if (this._slowTimer > 0) {
      this._slowTimer -= delta;
      if (this._slowTimer <= 0) {
        const level = LEVELS[this.levelIndex];
        for (const b of this.balls) {
          if (b.active) b.setSpeed(level.ballSpeed);
        }
        this._slowTimer = 0;
      }
    }

    // ── Ball movement ───────────────────────────────────
    for (const ball of this.balls) {
      if (!ball.active) continue;
      ball.update();

      // Wall reflection
      const wallHit = reflectBallWalls(ball);
      if (wallHit.bottom) {
        ball.active = false;
      }

      // Paddle reflection
      reflectBallPaddle(ball, this.paddle);

      // Brick collision
      for (const brick of this.bricks) {
        const result = ballBrickCollision(ball, brick);
        if (result.hit) {
          // Combo tracking
          const now = performance.now();
          if (now - this.lastComboTime < COMBO_TIMEOUT) {
            this.combo++;
          } else {
            this.combo = 1;
          }
          this.lastComboTime = now;

          // Score
          const baseScore = brick.score;
          const comboBonus = this.combo > 1
            ? Math.floor(baseScore * this.combo * COMBO_BONUS_FACTOR)
            : 0;
          this.score += baseScore + comboBonus;

          // Particles
          if (result.destroyed) {
            const cx = brick.x + brick.width / 2;
            const cy = brick.y + brick.height / 2;
            this.particleSystem.emit(createExplosion(cx, cy, brick.color));

            // Maybe drop powerup
            const powerup = maybeDropPowerup(cx, cy);
            if (powerup) this.powerups.push(powerup);
          }
        }
      }
    }

    // Remove inactive balls
    this.balls = this.balls.filter((b) => b.active);

    // If no balls left, lose a life
    if (this.balls.length === 0) {
      this.lives--;
      if (this.lives <= 0) {
        this.state.transition(States.GAME_OVER);
        this._saveHighScore();
        this._updateOverlay();
      } else {
        this._respawnBall();
      }
    }

    // ── Powerup movement & pickup ───────────────────────
    for (const p of this.powerups) {
      if (!p.active) continue;
      p.update();

      if (powerupHitsPaddle(p, this.paddle)) {
        p.active = false;
        applyPowerup(p.type, {
          paddle: this.paddle,
          balls: this.balls,
          callbacks: this._powerupCallbacks,
        });
      } else if (powerupOffScreen(p, CANVAS_HEIGHT)) {
        p.active = false;
      }
    }
    this.powerups = this.powerups.filter((p) => p.active);

    // ── Particles ───────────────────────────────────────
    this.particleSystem.update();

    // ── Level complete check ────────────────────────────
    if (this.bricks.every((b) => !b.alive)) {
      this.levelIndex++;
      if (this.levelIndex >= LEVELS.length) {
        this.state.transition(States.WIN);
        this._saveHighScore();
        this._updateOverlay();
      } else {
        this._loadLevel(this.levelIndex);
      }
    }
  }

  // ── Render ────────────────────────────────────────────

  _render() {
    this.renderer.drawBackground();
    this.renderer.drawBricks(this.bricks);
    this.renderer.drawPowerups(this.powerups);

    for (const ball of this.balls) {
      this.renderer.drawBall(ball);
    }

    this.renderer.drawPaddle(this.paddle);
    this.renderer.drawParticles(this.particleSystem.particles);

    const levelName = LEVELS[this.levelIndex]?.name ?? '';
    this.renderer.drawHUD(this.score, this.lives, levelName, this.combo);
  }

  // ── Helpers ───────────────────────────────────────────

  _loadLevel(index) {
    const level = LEVELS[index];
    this.levelIndex = index;
    this.bricks = generateBricks(level.grid);
    this.paddle = Paddle.create(CANVAS_WIDTH, CANVAS_HEIGHT, level.paddleWidth);
    this.balls = [];
    this.powerups = [];
    this.particleSystem.clear();
    this._widenTimer = 0;
    this._slowTimer = 0;
    this._respawnBall();
  }

  _respawnBall() {
    const level = LEVELS[this.levelIndex];
    const ball = createBallAbovePaddle(
      this.paddle.x,
      this.paddle.y,
      this.paddle.height,
      level.ballSpeed,
    );
    this.balls.push(ball);
  }

  _restart() {
    this.score = 0;
    this.lives = INITIAL_LIVES;
    this.levelIndex = 0;
    this.combo = 0;
    this._loadLevel(0);
  }

  _updateOverlay() {
    const titleEl = this.overlay.querySelector('#overlay-title');
    const msgEl = this.overlay.querySelector('#overlay-message');
    const subEl = this.overlay.querySelector('#overlay-sub');

    if (this.state.isPlaying) {
      this.overlay.classList.add('hidden');
      return;
    }

    this.overlay.classList.remove('hidden');

    if (this.state.isReady) {
      titleEl.textContent = 'BREAKOUT';
      msgEl.textContent = 'Press SPACE or Click to Start';
      subEl.textContent = 'Arrow Keys / Mouse to move paddle · P / ESC to pause';
    } else if (this.state.isPaused) {
      titleEl.textContent = 'PAUSED';
      msgEl.textContent = 'Press P or ESC to Resume';
      subEl.textContent = '';
    } else if (this.state.isGameOver) {
      titleEl.textContent = 'GAME OVER';
      this._setScoreDisplay(msgEl, 'Score: ', 'score-display', this.score);
      this._setScoreAndRestart(subEl, this.highScore);
    } else if (this.state.isWin) {
      titleEl.textContent = 'YOU WIN!';
      this._setScoreDisplay(msgEl, 'Final Score: ', 'score-display', this.score);
      this._setScoreAndRestart(subEl, this.highScore);
    }
  }

  /**
   * Safely set a score display element using textContent + a styled span.
   */
  _setScoreDisplay(el, prefix, className, value) {
    el.textContent = '';
    const textNode = document.createTextNode(prefix);
    el.appendChild(textNode);
    const span = document.createElement('span');
    span.className = className;
    span.textContent = String(value);
    el.appendChild(span);
  }

  /**
   * Safely set the sub-element with high score and restart prompt.
   */
  _setScoreAndRestart(el, highScore) {
    el.textContent = '';
    const hsPrefix = document.createTextNode('High Score: ');
    el.appendChild(hsPrefix);
    const hsSpan = document.createElement('span');
    hsSpan.className = 'high-score';
    hsSpan.textContent = String(highScore);
    el.appendChild(hsSpan);
    const br = document.createElement('br');
    el.appendChild(br);
    el.appendChild(document.createTextNode('Press SPACE or Click to Restart'));
  }

  _loadHighScore() {
    try {
      return parseInt(localStorage.getItem('breakout_high_score') || '0', 10);
    } catch {
      return 0;
    }
  }

  _saveHighScore() {
    if (this.score > this.highScore) {
      this.highScore = this.score;
      try {
        localStorage.setItem('breakout_high_score', String(this.score));
      } catch { /* ignore */ }
    }
  }
}

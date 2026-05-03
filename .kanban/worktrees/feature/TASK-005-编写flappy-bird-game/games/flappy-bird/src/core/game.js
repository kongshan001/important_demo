/**
 * Game Class - Main game loop and module coordination
 * Orchestrates all game subsystems: bird, pipes, ground, particles, input, state, renderer.
 */
import {
  CANVAS_WIDTH, CANVAS_HEIGHT, GROUND_HEIGHT,
  HIGH_SCORE_KEY, STATE_WAITING, STATE_PLAYING, STATE_GAME_OVER,
  BOB_AMPLITUDE, BOB_FREQUENCY, getScrollSpeed
} from '../config.js';
import { Bird } from './bird.js';
import { PipeManager } from './pipe.js';
import { Ground } from './ground.js';
import { ParticleSystem } from './particle.js';
import { GameStateMachine } from '../state.js';
import { birdPipeCollision, birdBoundaryCollision } from '../physics/collision.js';
import { renderScene } from '../renderer.js';

export class Game {
  /**
   * @param {HTMLCanvasElement} canvas - The game canvas element
   * @param {import('../input.js').InputManager} inputManager - Input handler
   */
  constructor(canvas, inputManager) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = inputManager;

    // Game objects
    this.bird = new Bird();
    this.pipeManager = new PipeManager();
    this.ground = new Ground();
    this.particles = new ParticleSystem();
    this.stateMachine = new GameStateMachine();

    // Game state
    this.score = 0;
    this.highScore = this._loadHighScore();
    this.elapsedTime = 0;
    this.scrollOffset = 0;
    this.lastTimestamp = 0;
    this._animFrameId = null;

    // Set bird initial Y to center of play area
    this._birdStartY = (CANVAS_HEIGHT - GROUND_HEIGHT) / 2 - this.bird.height / 2;
    this.bird.reset(this._birdStartY);
  }

  /**
   * Start the game loop.
   */
  start() {
    this.input.bind();
    this.lastTimestamp = performance.now();
    this._loop = this._loop.bind(this);
    this._animFrameId = requestAnimationFrame(this._loop);
  }

  /**
   * Stop the game loop.
   */
  stop() {
    if (this._animFrameId) {
      cancelAnimationFrame(this._animFrameId);
      this._animFrameId = null;
    }
    this.input.unbind();
  }

  /**
   * Main game loop, driven by requestAnimationFrame.
   * @param {number} timestamp - Current timestamp from rAF
   * @private
   */
  _loop(timestamp) {
    const dt = Math.min((timestamp - this.lastTimestamp) / 1000, 0.05); // cap at 50ms
    this.lastTimestamp = timestamp;
    this.elapsedTime += dt;

    this._update(dt);
    this._render();

    this._animFrameId = requestAnimationFrame(this._loop);
  }

  /**
   * Update all game systems for one frame.
   * @param {number} dt - Delta time in seconds
   * @private
   */
  _update(dt) {
    const speed = getScrollSpeed(this.score);

    // Check input
    const jumpRequested = this.input.isJumpRequested();
    this.input.consumeJump();

    if (this.stateMachine.is(STATE_WAITING)) {
      // Bobbing animation in waiting state
      this.bird.y = this._birdStartY +
        Math.sin(this.elapsedTime * BOB_FREQUENCY * Math.PI * 2) * BOB_AMPLITUDE;
      this.bird.rotation = 0;
      this.ground.update(dt, speed);

      if (jumpRequested) {
        this.stateMachine.transition(STATE_PLAYING);
        this.bird.reset(this._birdStartY);
        this.bird.jump();
        this.pipeManager.reset();
        this.ground.reset();
        this.particles.clear();
        this.score = 0;
        this.scrollOffset = 0;
      }
    } else if (this.stateMachine.is(STATE_PLAYING)) {
      // Handle jump input
      if (jumpRequested) {
        this.bird.jump();
      }

      // Update physics
      this.bird.update(dt);
      this.pipeManager.update(dt, this.score);
      this.ground.update(dt, speed);
      this.particles.update(dt);
      this.scrollOffset += speed * dt;

      // Check scoring
      const newScore = this.pipeManager.checkScore(this.bird);
      if (newScore > 0) {
        this.score += newScore;
        // Celebration particles at pipe gap
        const lastPipe = this.pipeManager.pipes[this.pipeManager.pipes.length - 1];
        if (lastPipe) {
          this.particles.scoreCelebration(lastPipe.x, lastPipe.gapCenter);
        }
      }

      // Collision detection
      const birdBox = this.bird.getBoundingBox();
      let collision = birdBoundaryCollision(birdBox, CANVAS_HEIGHT, GROUND_HEIGHT);

      if (!collision) {
        for (const pipe of this.pipeManager.pipes) {
          if (birdPipeCollision(birdBox, pipe.getPipeBoxes())) {
            collision = true;
            break;
          }
        }
      }

      if (collision) {
        this.stateMachine.transition(STATE_GAME_OVER);
        this.particles.deathExplosion(
          this.bird.x + this.bird.width / 2,
          this.bird.y + this.bird.height / 2
        );
        this._saveHighScore();
      }
    } else if (this.stateMachine.is(STATE_GAME_OVER)) {
      // Update particles in game over
      this.particles.update(dt);

      if (jumpRequested) {
        this.stateMachine.transition(STATE_WAITING);
        this.bird.reset(this._birdStartY);
        this.pipeManager.reset();
        this.ground.reset();
        this.particles.clear();
        this.score = 0;
        this.scrollOffset = 0;
      }
    }
  }

  /**
   * Render the current frame.
   * @private
   */
  _render() {
    const scene = {
      bird: this.bird,
      pipes: this.pipeManager.pipes,
      ground: this.ground,
      particleSystem: this.particles,
      score: this.score,
      highScore: this.highScore,
      state: this.stateMachine.state,
      scrollOffset: this.scrollOffset,
      time: this.elapsedTime
    };
    renderScene(this.ctx, scene);
  }

  /**
   * Load high score from localStorage.
   * @returns {number}
   * @private
   */
  _loadHighScore() {
    try {
      const stored = localStorage.getItem(HIGH_SCORE_KEY);
      return stored ? parseInt(stored, 10) : 0;
    } catch {
      return 0;
    }
  }

  /**
   * Save high score to localStorage if current score beats it.
   * @private
   */
  _saveHighScore() {
    if (this.score > this.highScore) {
      this.highScore = this.score;
      try {
        localStorage.setItem(HIGH_SCORE_KEY, String(this.highScore));
      } catch {
        // localStorage unavailable, ignore
      }
    }
  }
}

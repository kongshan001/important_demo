/**
 * @fileoverview Main game logic.
 * Integrates all subsystems: physics, collisions, scoring, entities.
 */

import {
  GRAVITY, FRICTION, MAX_BALL_SPEED, BALL_INITIAL_COUNT,
  MAX_SIMULTANEOUS_BALLS, MULTI_BALL_SCORE_THRESHOLD,
  CANVAS_WIDTH, CANVAS_HEIGHT, BALL_RADIUS,
  PLUNGER_LANE_X, PLUNGER_LANE_WIDTH,
  FLIPPER_LEFT_PIVOT_X, FLIPPER_RIGHT_PIVOT_X, FLIPPER_PIVOT_Y_OFFSET,
  BUMPER_SCORE,
  LEVEL_TRANSITION_DURATION, SCORE_FLOAT_Y_OFFSET, COMBO_FLOAT_Y_OFFSET,
  COLLISION_COOLDOWN,
  GameState,
} from '../config.js';

import { vec2, vecClampLength, vecLength, applyGravity, applyFriction } from './physics.js';
import { computeBounceVelocity } from './collision.js';
import { createBall } from './ball.js';
import { createFlipper } from './flipper.js';
import { createPlunger } from './plunger.js';
import { createParticleSystem } from './particle.js';
import { createScoringManager } from './scoring.js';
import { createLevelManager } from './levels.js';
import { createAudioEngine } from './audio.js';

/**
 * Create the game engine.
 * @param {object} options
 * @param {object} options.stateMachine - State machine for game states
 * @returns {object} Game engine
 */
export function createGame(options = {}) {
  const stateMachine = options.stateMachine;

  // Subsystems
  const scoring = createScoringManager();
  const levelManager = createLevelManager();
  const particleSystem = createParticleSystem();
  const audio = createAudioEngine();
  const plunger = createPlunger();

  // Flippers
  const leftFlipper = createFlipper({
    pivotX: FLIPPER_LEFT_PIVOT_X,
    pivotY: CANVAS_HEIGHT - FLIPPER_PIVOT_Y_OFFSET,
    side: 'left',
  });
  const rightFlipper = createFlipper({
    pivotX: FLIPPER_RIGHT_PIVOT_X,
    pivotY: CANVAS_HEIGHT - FLIPPER_PIVOT_Y_OFFSET,
    side: 'right',
  });

  // Balls
  let balls = [];
  let ballsRemaining = BALL_INITIAL_COUNT;
  let gameTime = 0;
  let multiBallTriggered = false;
  let levelTransitionTimer = 0;

  // Entities for current level
  let bumpers = [];
  let slingshots = [];
  let walls = [];

  // Plunger state
  let waitingBall = null;
  let plungerCharging = false;
  let levelTransitionState = null; // null | 'waiting'
  let levelTransitionElapsed = 0;

  // Collision cooldown map: entity -> remaining cooldown time (seconds)
  const collisionCooldowns = new Map();

  /**
   * Initialize a new game.
   */
  function initGame() {
    scoring.reset();
    levelManager.reset();
    particleSystem.reset();
    balls = [];
    ballsRemaining = BALL_INITIAL_COUNT;
    gameTime = 0;
    multiBallTriggered = false;
    levelTransitionTimer = 0;
    levelTransitionState = null;
    levelTransitionElapsed = 0;
    collisionCooldowns.clear();

    // Build level entities
    const entities = levelManager.buildEntities();
    bumpers = entities.bumpers;
    slingshots = entities.slingshots;
    walls = entities.walls;

    // Reset flippers
    leftFlipper.reset();
    rightFlipper.reset();
    plunger.reset();

    // Prepare first ball in plunger lane
    prepareNewBall();
  }

  /**
   * Prepare a new ball in the plunger lane.
   */
  function prepareNewBall() {
    const ball = createBall({
      x: plunger.getCenterX(),
      y: plunger.getBallStartY(),
    });
    ball.activate();
    waitingBall = ball;
    balls.push(ball);
  }

  /**
   * Launch the waiting ball from the plunger.
   * @param {number} speed - Launch speed (negative = upward)
   */
  function launchBall(speed) {
    if (!waitingBall) return;
    waitingBall.setVelocity(0, speed);
    waitingBall = null;
  }

  /**
   * Process a game action.
   * @param {string} action
   */
  function processAction(action) {
    switch (action) {
      case 'START':
        if (stateMachine.isReady()) {
          stateMachine.transition(GameState.PLAYING);
          initGame();
          audio.init();
        }
        break;
      case 'PAUSE':
        if (stateMachine.isPlaying()) {
          stateMachine.transition(GameState.PAUSED);
        } else if (stateMachine.isPaused()) {
          stateMachine.transition(GameState.PLAYING);
        }
        break;
      case 'RESTART':
        if (stateMachine.isGameOver()) {
          stateMachine.transition(GameState.READY);
          stateMachine.transition(GameState.PLAYING);
          initGame();
          audio.init();
        }
        break;
    }
  }

  /**
   * Update game state.
   * @param {number} dt - Delta time in milliseconds
   */
  function update(dt) {
    const dtSec = dt / 1000;
    gameTime += dtSec;

    if (!stateMachine.isPlaying()) return;

    // Handle level transition (dt-based, no setTimeout)
    if (levelTransitionTimer > 0) {
      levelTransitionTimer -= dt;
      levelTransitionElapsed += dt;
      if (levelTransitionTimer <= 0) {
        levelTransitionTimer = 0;
        // Advance level
        if (levelManager.advance()) {
          const entities = levelManager.buildEntities();
          bumpers = entities.bumpers;
          slingshots = entities.slingshots;
          walls = entities.walls;
        }
      }
      // During transition, only process the timer -- wait for transition to end
      if (levelTransitionState === 'waiting') {
        if (levelTransitionElapsed >= LEVEL_TRANSITION_DURATION) {
          if (stateMachine.isLevelComplete()) {
            stateMachine.transition(GameState.PLAYING);
          }
          levelTransitionState = null;
          levelTransitionElapsed = 0;
        }
        return;
      }
      return;
    }

    // Update plunger
    plunger.update(dtSec);
    if (waitingBall) {
      waitingBall.setPosition(plunger.getCenterX(), plunger.getBallStartY());
    }

    // Update flippers
    leftFlipper.update(dtSec);
    rightFlipper.update(dtSec);

    // Update entity flash timers
    for (const bumper of bumpers) {
      bumper.update(dtSec);
    }
    for (const slingshot of slingshots) {
      slingshot.update(dtSec);
    }

    // Update particles
    particleSystem.update(dtSec);

    // Tick collision cooldowns
    for (const [key, remaining] of collisionCooldowns) {
      const updated = remaining - dtSec;
      if (updated <= 0) {
        collisionCooldowns.delete(key);
      } else {
        collisionCooldowns.set(key, updated);
      }
    }

    // Update each ball
    for (let i = balls.length - 1; i >= 0; i--) {
      const ball = balls[i];
      if (!ball.isActive()) continue;

      // Apply gravity
      const newVy = ball.vy + GRAVITY * dtSec;
      ball.setVelocity(ball.vx, newVy);

      // Update position
      ball.update(dtSec);

      // Collision detection
      handleBallCollisions(ball);

      // Check drain (ball fell below canvas)
      if (ball.y > CANVAS_HEIGHT + BALL_RADIUS * 2) {
        ball.deactivate();
        handleBallDrain();
      }
    }

    // Clean up inactive balls
    balls = balls.filter(b => b.isActive());

    // Check level advancement
    if (levelManager.canAdvance(scoring.getScore())) {
      stateMachine.transition(GameState.LEVEL_COMPLETE);
      levelTransitionTimer = LEVEL_TRANSITION_DURATION;
      levelTransitionElapsed = 0;
      levelTransitionState = 'waiting';
    }

    // Check multi-ball trigger
    if (!multiBallTriggered && scoring.getScore() >= MULTI_BALL_SCORE_THRESHOLD) {
      multiBallTriggered = true;
      spawnMultiBall();
    }
  }

  /**
   * Handle all collisions for a ball.
   * @param {object} ball
   */
  function handleBallCollisions(ball) {
    // Flipper collisions
    checkFlipperCollision(ball, leftFlipper);
    checkFlipperCollision(ball, rightFlipper);

    // Bumper collisions
    for (const bumper of bumpers) {
      const result = bumper.checkCollision(ball);
      if (result.colliding) {
        // Separate ball from bumper
        separateBall(ball, result.normal, result.depth);

        // Check cooldown to prevent velocity accumulation
        const cooldownKey = `bumper_${bumper.x}_${bumper.y}`;
        const cooldownRemaining = collisionCooldowns.get(cooldownKey) || 0;
        if (cooldownRemaining <= 0) {
          const newVel = bumper.computeBounce(vec2(ball.vx, ball.vy), result.normal);
          ball.setVelocity(newVel.x, newVel.y);
          collisionCooldowns.set(cooldownKey, COLLISION_COOLDOWN);

          // Scoring and effects
          const hitResult = scoring.recordHit('bumper', bumper.score, gameTime);
          particleSystem.emitSparks(ball.x, ball.y);
          particleSystem.emitScoreFloat(ball.x, ball.y + SCORE_FLOAT_Y_OFFSET, hitResult.points);
          if (hitResult.isNewCombo) {
            particleSystem.emitComboFloat(ball.x, ball.y + COMBO_FLOAT_Y_OFFSET, hitResult.comboMultiplier);
          }
          audio.playBumperHit();
        }
        bumper.hit();
      }
    }

    // Slingshot collisions
    for (const slingshot of slingshots) {
      const result = slingshot.checkCollision(ball);
      if (result.colliding) {
        separateBall(ball, result.normal, result.depth);

        const cooldownKey = `slingshot_${slingshot.vertices[0].x}_${slingshot.vertices[0].y}`;
        const cooldownRemaining = collisionCooldowns.get(cooldownKey) || 0;
        if (cooldownRemaining <= 0) {
          const newVel = slingshot.computeBounce(vec2(ball.vx, ball.vy), result.normal);
          ball.setVelocity(newVel.x, newVel.y);
          collisionCooldowns.set(cooldownKey, COLLISION_COOLDOWN);

          const hitResult = scoring.recordHit('slingshot', slingshot.score, gameTime);
          particleSystem.emitSparks(ball.x, ball.y);
          particleSystem.emitScoreFloat(ball.x, ball.y + SCORE_FLOAT_Y_OFFSET, hitResult.points);
          audio.playSlingshotHit();
        }
        slingshot.hit();
      }
    }

    // Wall collisions
    for (const wall of walls) {
      const result = wall.checkCollision(ball);
      if (result.colliding) {
        separateBall(ball, result.normal, result.depth);
        const newVel = wall.computeBounce(vec2(ball.vx, ball.vy), result.normal);
        // Apply friction on wall contact
        const frictioned = applyFriction(newVel, FRICTION);
        ball.setVelocity(frictioned.x, frictioned.y);
        wall.hit();
      }
    }

    // Plunger lane boundaries
    constrainToPlungerLane(ball);
  }

  /**
   * Check and handle flipper collision.
   * @param {object} ball
   * @param {object} flipper
   */
  function checkFlipperCollision(ball, flipper) {
    const result = flipper.checkCollision(ball);
    if (!result.colliding) return;

    separateBall(ball, result.normal, result.depth);
    const newVel = flipper.computeBounce(
      vec2(ball.vx, ball.vy),
      result.normal,
      result.contactPoint
    );
    ball.setVelocity(newVel.x, newVel.y);

    if (flipper.getIsActive()) {
      particleSystem.emitFlipperSparks(result.contactPoint.x, result.contactPoint.y);
      audio.playFlipper();
    }
  }

  /**
   * Separate ball from collision surface.
   * @param {object} ball
   * @param {{ x: number, y: number }} normal
   * @param {number} depth
   */
  function separateBall(ball, normal, depth) {
    if (depth <= 0) return;
    ball.x += normal.x * depth;
    ball.y += normal.y * depth;
  }

  /**
   * Keep ball in the plunger lane if it hasn't been launched yet.
   * Constrains ball X position within the plunger lane boundaries.
   * @param {object} ball
   */
  function constrainToPlungerLane(ball) {
    if (ball !== waitingBall) return;
    const laneLeft = PLUNGER_LANE_X;
    const laneRight = PLUNGER_LANE_X + PLUNGER_LANE_WIDTH;
    if (ball.x - ball.radius < laneLeft) {
      ball.x = laneLeft + ball.radius;
      ball.vx = 0;
    }
    if (ball.x + ball.radius > laneRight) {
      ball.x = laneRight - ball.radius;
      ball.vx = 0;
    }
  }

  /**
   * Handle a ball draining (falling off bottom).
   */
  function handleBallDrain() {
    audio.playDrain();
    ballsRemaining--;

    if (ballsRemaining <= 0) {
      stateMachine.transition(GameState.GAME_OVER);
      scoring.persistHighScore();
    } else {
      // Prepare next ball
      scoring.resetCombo();
      if (balls.filter(b => b.isActive()).length === 0) {
        prepareNewBall();
      }
    }
  }

  /**
   * Spawn an additional ball for multi-ball mode.
   */
  function spawnMultiBall() {
    const activeBalls = balls.filter(b => b.isActive()).length;
    if (activeBalls >= MAX_SIMULTANEOUS_BALLS) return;

    const newBall = createBall({
      x: CANVAS_WIDTH / 2,
      y: 100,
    });
    newBall.activate();
    newBall.setVelocity(
      (Math.random() - 0.5) * 200,
      100 + Math.random() * 100
    );
    balls.push(newBall);
  }

  /**
   * Handle plunger charge start.
   */
  function handlePlungerCharge() {
    if (!waitingBall || plungerCharging) return;
    plungerCharging = true;
    plunger.startCharge();
    audio.startPlungerCharge();
  }

  /**
   * Handle plunger release.
   */
  function handlePlungerRelease() {
    if (!plungerCharging) return;
    plungerCharging = false;
    const speed = plunger.release();
    launchBall(speed);
    audio.playPlungerLaunch();
  }

  /**
   * Get a snapshot of the entire game state for rendering.
   * @returns {object}
   */
  function getSnapshot() {
    return {
      state: stateMachine.getState(),
      score: scoring.getScore(),
      highScore: scoring.getHighScore(),
      ballsRemaining,
      comboCount: scoring.getComboCount(),
      comboMultiplier: scoring.getComboMultiplier(),
      comboActive: scoring.isComboActive(),
      currentLevel: levelManager.getCurrentLevelNumber(),
      levelName: levelManager.getCurrentLevel().name,
      targetScore: levelManager.getTargetScore(),

      balls: balls.filter(b => b.isActive()).map(b => b.getSnapshot()),
      leftFlipper: leftFlipper.getSnapshot(),
      rightFlipper: rightFlipper.getSnapshot(),
      plunger: plunger.getSnapshot(),
      bumpers: bumpers.map(b => b.getSnapshot()),
      slingshots: slingshots.map(s => s.getSnapshot()),
      walls: walls.map(w => w.getSnapshot()),
      particles: particleSystem.getParticles(),

      waitingBall: waitingBall ? waitingBall.getSnapshot() : null,
    };
  }

  return {
    update,
    processAction,
    getSnapshot,
    initGame,
    handlePlungerCharge,
    handlePlungerRelease,
    prepareNewBall,

    // Expose subsystems for testing
    scoring,
    levelManager,
    particleSystem,
    audio,
    plunger,
    leftFlipper,
    rightFlipper,
    getBalls: () => balls,
    getBallsRemaining: () => ballsRemaining,
    getGameTime: () => gameTime,
  };
}

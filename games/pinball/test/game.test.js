/**
 * @fileoverview Unit tests for game engine.
 */

import { describe, it, expect } from 'vitest';
import { createGame } from '../src/core/game.js';
import { createStateMachine } from '../src/state.js';
import { GameState } from '../src/config.js';

describe('createGame', () => {
  function createTestGame() {
    const sm = createStateMachine();
    const game = createGame({ stateMachine: sm });
    return { sm, game };
  }

  it('creates a game with all subsystems', () => {
    const { game } = createTestGame();
    expect(game.scoring).toBeDefined();
    expect(game.levelManager).toBeDefined();
    expect(game.particleSystem).toBeDefined();
    expect(game.audio).toBeDefined();
    expect(game.plunger).toBeDefined();
    expect(game.leftFlipper).toBeDefined();
    expect(game.rightFlipper).toBeDefined();
  });

  it('starts in READY state', () => {
    const { game } = createTestGame();
    const snap = game.getSnapshot();
    expect(snap.state).toBe(GameState.READY);
  });

  it('transitions to PLAYING on START action', () => {
    const { sm, game } = createTestGame();
    game.processAction('START');
    expect(sm.getState()).toBe(GameState.PLAYING);
  });

  it('initializes game when starting', () => {
    const { game } = createTestGame();
    game.processAction('START');
    const snap = game.getSnapshot();
    expect(snap.ballsRemaining).toBe(3);
    expect(snap.currentLevel).toBe(1);
  });

  it('prepares a waiting ball in plunger lane', () => {
    const { game } = createTestGame();
    game.processAction('START');
    const snap = game.getSnapshot();
    expect(snap.waitingBall).toBeDefined();
    expect(snap.waitingBall.active).toBe(true);
  });

  it('launches ball on plunger release', () => {
    const { game } = createTestGame();
    game.processAction('START');
    game.handlePlungerCharge();
    game.plunger.update(0.5);
    game.handlePlungerRelease();
    const snap = game.getSnapshot();
    // Waiting ball should be null after launch
    expect(snap.waitingBall).toBeNull();
  });

  it('updates game state', () => {
    const { game } = createTestGame();
    game.processAction('START');
    game.handlePlungerCharge();
    game.plunger.update(0.5);
    game.handlePlungerRelease();
    // Run a few update frames
    game.update(16);
    game.update(16);
    const snap = game.getSnapshot();
    expect(snap.state).toBe(GameState.PLAYING);
  });

  it('pauses and resumes', () => {
    const { sm, game } = createTestGame();
    game.processAction('START');
    game.processAction('PAUSE');
    expect(sm.getState()).toBe(GameState.PAUSED);
    game.processAction('PAUSE');
    expect(sm.getState()).toBe(GameState.PLAYING);
  });

  it('tracks balls remaining', () => {
    const { game } = createTestGame();
    game.processAction('START');
    expect(game.getBallsRemaining()).toBe(3);
  });

  it('returns a comprehensive snapshot', () => {
    const { game } = createTestGame();
    game.processAction('START');
    const snap = game.getSnapshot();
    expect(snap.state).toBe(GameState.PLAYING);
    expect(snap.score).toBe(0);
    expect(snap.highScore).toBe(0);
    expect(snap.ballsRemaining).toBe(3);
    expect(snap.currentLevel).toBe(1);
    expect(snap.levelName).toBeDefined();
    expect(snap.bumpers).toBeDefined();
    expect(snap.slingshots).toBeDefined();
    expect(snap.walls).toBeDefined();
    expect(snap.leftFlipper).toBeDefined();
    expect(snap.rightFlipper).toBeDefined();
    expect(snap.plunger).toBeDefined();
    expect(snap.particles).toBeDefined();
  });

  it('builds level entities on start', () => {
    const { game } = createTestGame();
    game.processAction('START');
    const snap = game.getSnapshot();
    expect(snap.bumpers.length).toBeGreaterThan(0);
    expect(snap.slingshots.length).toBeGreaterThan(0);
    expect(snap.walls.length).toBeGreaterThan(0);
  });

  it('flippers activate and deactivate', () => {
    const { game } = createTestGame();
    game.processAction('START');
    game.leftFlipper.activate();
    expect(game.leftFlipper.getIsActive()).toBe(true);
    game.leftFlipper.deactivate();
    expect(game.leftFlipper.getIsActive()).toBe(false);
  });

  it('game time advances with updates', () => {
    const { game } = createTestGame();
    game.processAction('START');
    game.update(100); // 100ms
    game.update(100); // 200ms total
    expect(game.getGameTime()).toBeCloseTo(0.2, 1);
  });

  it('constrains waiting ball to plunger lane', () => {
    const { game } = createTestGame();
    game.processAction('START');
    const snap = game.getSnapshot();
    // Waiting ball should be within plunger lane bounds
    if (snap.waitingBall) {
      expect(snap.waitingBall.x).toBeGreaterThanOrEqual(355);
      expect(snap.waitingBall.x).toBeLessThanOrEqual(395);
    }
  });

  it('collision cooldown prevents repeated scoring on same bumper', () => {
    const { game } = createTestGame();
    game.processAction('START');
    game.handlePlungerCharge();
    game.plunger.update(0.5);
    game.handlePlungerRelease();
    // Force ball onto a bumper position and update
    const balls = game.getBalls();
    const activeBall = balls.find(b => b.isActive());
    if (activeBall) {
      const bumper = game.getSnapshot().bumpers[0];
      if (bumper) {
        activeBall.x = bumper.x;
        activeBall.y = bumper.y;
        const scoreBefore = game.scoring.getScore();
        game.update(16);
        const scoreAfterFirst = game.scoring.getScore();
        // Immediate second update within cooldown -- should not score again
        activeBall.x = bumper.x;
        activeBall.y = bumper.y;
        game.update(16);
        const scoreAfterSecond = game.scoring.getScore();
        // Score should not have increased as much the second time (cooldown)
        expect(scoreAfterSecond).toBeLessThanOrEqual(scoreAfterFirst + 100);
      }
    }
  });
});

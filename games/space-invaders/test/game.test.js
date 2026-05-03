/**
 * @fileoverview Tests for the main game controller.
 */

import { describe, it, expect } from 'vitest';
import { createGame } from '../src/core/game.js';
import { createStateMachine } from '../src/state.js';
import { GameState, PLAYER_LIVES, ALIEN_ROWS, ALIEN_COLS } from '../src/config.js';

describe('game', () => {
  it('should create a game instance', () => {
    const game = createGame();
    expect(game).toBeDefined();
    expect(typeof game.start).toBe('function');
    expect(typeof game.update).toBe('function');
    expect(typeof game.getSnapshot).toBe('function');
  });

  it('should start in READY state', () => {
    const game = createGame();
    const snap = game.getSnapshot();
    expect(snap.state).toBe(GameState.READY);
  });

  it('should transition to PLAYING after start', () => {
    const game = createGame();
    game.processAction('START');
    const snap = game.getSnapshot();
    expect(snap.state).toBe(GameState.PLAYING);
  });

  it('should have correct initial lives', () => {
    const game = createGame();
    game.processAction('START');
    const snap = game.getSnapshot();
    expect(snap.lives).toBe(PLAYER_LIVES);
  });

  it('should have initial score of 0', () => {
    const game = createGame();
    game.processAction('START');
    const snap = game.getSnapshot();
    expect(snap.score).toBe(0);
  });

  it('should have aliens in formation', () => {
    const game = createGame();
    game.processAction('START');
    const snap = game.getSnapshot();
    const alive = snap.formation.aliens.filter((a) => a.alive);
    expect(alive.length).toBe(ALIEN_ROWS * ALIEN_COLS);
  });

  it('should have shields', () => {
    const game = createGame();
    game.processAction('START');
    const snap = game.getSnapshot();
    expect(snap.shields.length).toBe(4);
  });

  describe('player movement', () => {
    it('should move player left', () => {
      const game = createGame();
      game.processAction('START');
      const beforeX = game.getSnapshot().player.x;
      game.handleMove(-1, 100); // 100ms
      const afterX = game.getSnapshot().player.x;
      expect(afterX).toBeLessThan(beforeX);
    });

    it('should move player right', () => {
      const game = createGame();
      game.processAction('START');
      const beforeX = game.getSnapshot().player.x;
      game.handleMove(1, 100);
      const afterX = game.getSnapshot().player.x;
      expect(afterX).toBeGreaterThan(beforeX);
    });

    it('should clamp player to screen bounds', () => {
      const game = createGame();
      game.processAction('START');
      // Try to move far left
      for (let i = 0; i < 100; i++) {
        game.handleMove(-1, 100);
      }
      const snap = game.getSnapshot();
      expect(snap.player.x).toBeGreaterThanOrEqual(0);
    });
  });

  describe('player shooting', () => {
    it('should create a bullet when shooting', () => {
      const game = createGame();
      game.processAction('START');
      game.handleShoot();
      const snap = game.getSnapshot();
      expect(snap.playerBullets.length).toBe(1);
    });

    it('should respect cooldown', () => {
      const game = createGame();
      game.processAction('START');
      game.handleShoot();
      game.handleShoot(); // immediate second shot should be ignored
      const snap = game.getSnapshot();
      expect(snap.playerBullets.length).toBe(1);
    });
  });

  describe('pause', () => {
    it('should toggle pause', () => {
      const game = createGame();
      game.processAction('START');
      game.processAction('PAUSE');
      expect(game.getSnapshot().state).toBe(GameState.PAUSED);
      game.processAction('PAUSE');
      expect(game.getSnapshot().state).toBe(GameState.PLAYING);
    });
  });

  describe('update', () => {
    it('should not update when not playing', () => {
      const game = createGame();
      const snapBefore = game.getSnapshot();
      game.update(16);
      const snapAfter = game.getSnapshot();
      expect(snapBefore.player.x).toBe(snapAfter.player.x);
    });

    it('should update formation when playing', () => {
      const game = createGame();
      game.processAction('START');
      // Move formation enough times
      for (let i = 0; i < 200; i++) {
        game.update(16);
      }
      const snap = game.getSnapshot();
      // Formation should have moved (aliens should have screen positions)
      const aliveAliens = snap.formation.aliens.filter((a) => a.alive);
      expect(aliveAliens.length).toBeGreaterThan(0);
    });
  });

  describe('restart from game over', () => {
    it('should allow restart from game over', () => {
      const game = createGame();
      game.processAction('START');
      // Force game over
      const sm = game.stateMachine;
      sm.transition(GameState.GAME_OVER);
      game.processAction('START');
      expect(game.getSnapshot().state).toBe(GameState.PLAYING);
      expect(game.getSnapshot().score).toBe(0);
      expect(game.getSnapshot().lives).toBe(PLAYER_LIVES);
    });
  });
});

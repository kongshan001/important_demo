/**
 * state.test.js - Tests for GameState finite state machine
 */

import { describe, it, expect } from 'vitest';
import { GameState, States } from '../src/state.js';

describe('GameState', () => {
  it('starts in READY state', () => {
    const gs = new GameState();
    expect(gs.current).toBe(States.READY);
  });

  // ── Convenience getters ─────────────────────────────────

  it('isReady returns true in READY state', () => {
    const gs = new GameState();
    expect(gs.isReady).toBe(true);
    expect(gs.isPlaying).toBe(false);
    expect(gs.isPaused).toBe(false);
    expect(gs.isGameOver).toBe(false);
    expect(gs.isWin).toBe(false);
  });

  // ── Valid transitions ───────────────────────────────────

  it('READY -> PLAYING is valid', () => {
    const gs = new GameState();
    const result = gs.transition(States.PLAYING);
    expect(result).toBe(true);
    expect(gs.current).toBe(States.PLAYING);
    expect(gs.isPlaying).toBe(true);
  });

  it('PLAYING -> PAUSED is valid', () => {
    const gs = new GameState();
    gs.transition(States.PLAYING);
    const result = gs.transition(States.PAUSED);
    expect(result).toBe(true);
    expect(gs.current).toBe(States.PAUSED);
    expect(gs.isPaused).toBe(true);
  });

  it('PAUSED -> PLAYING is valid', () => {
    const gs = new GameState();
    gs.transition(States.PLAYING);
    gs.transition(States.PAUSED);
    const result = gs.transition(States.PLAYING);
    expect(result).toBe(true);
    expect(gs.current).toBe(States.PLAYING);
  });

  it('PLAYING -> GAME_OVER is valid', () => {
    const gs = new GameState();
    gs.transition(States.PLAYING);
    const result = gs.transition(States.GAME_OVER);
    expect(result).toBe(true);
    expect(gs.current).toBe(States.GAME_OVER);
    expect(gs.isGameOver).toBe(true);
  });

  it('PLAYING -> WIN is valid', () => {
    const gs = new GameState();
    gs.transition(States.PLAYING);
    const result = gs.transition(States.WIN);
    expect(result).toBe(true);
    expect(gs.current).toBe(States.WIN);
    expect(gs.isWin).toBe(true);
  });

  it('PLAYING -> READY is valid', () => {
    const gs = new GameState();
    gs.transition(States.PLAYING);
    const result = gs.transition(States.READY);
    expect(result).toBe(true);
    expect(gs.current).toBe(States.READY);
  });

  it('PAUSED -> READY is valid', () => {
    const gs = new GameState();
    gs.transition(States.PLAYING);
    gs.transition(States.PAUSED);
    const result = gs.transition(States.READY);
    expect(result).toBe(true);
    expect(gs.current).toBe(States.READY);
  });

  it('GAME_OVER -> READY is valid', () => {
    const gs = new GameState();
    gs.transition(States.PLAYING);
    gs.transition(States.GAME_OVER);
    const result = gs.transition(States.READY);
    expect(result).toBe(true);
    expect(gs.current).toBe(States.READY);
  });

  it('WIN -> READY is valid', () => {
    const gs = new GameState();
    gs.transition(States.PLAYING);
    gs.transition(States.WIN);
    const result = gs.transition(States.READY);
    expect(result).toBe(true);
    expect(gs.current).toBe(States.READY);
  });

  // ── Invalid transitions ─────────────────────────────────

  it('READY -> PAUSED is invalid', () => {
    const gs = new GameState();
    const result = gs.transition(States.PAUSED);
    expect(result).toBe(false);
    expect(gs.current).toBe(States.READY);
  });

  it('READY -> GAME_OVER is invalid', () => {
    const gs = new GameState();
    const result = gs.transition(States.GAME_OVER);
    expect(result).toBe(false);
    expect(gs.current).toBe(States.READY);
  });

  it('READY -> WIN is invalid', () => {
    const gs = new GameState();
    const result = gs.transition(States.WIN);
    expect(result).toBe(false);
    expect(gs.current).toBe(States.READY);
  });

  it('PAUSED -> GAME_OVER is invalid', () => {
    const gs = new GameState();
    gs.transition(States.PLAYING);
    gs.transition(States.PAUSED);
    const result = gs.transition(States.GAME_OVER);
    expect(result).toBe(false);
    expect(gs.current).toBe(States.PAUSED);
  });

  it('PAUSED -> WIN is invalid', () => {
    const gs = new GameState();
    gs.transition(States.PLAYING);
    gs.transition(States.PAUSED);
    const result = gs.transition(States.WIN);
    expect(result).toBe(false);
    expect(gs.current).toBe(States.PAUSED);
  });

  it('GAME_OVER -> PLAYING is invalid', () => {
    const gs = new GameState();
    gs.transition(States.PLAYING);
    gs.transition(States.GAME_OVER);
    const result = gs.transition(States.PLAYING);
    expect(result).toBe(false);
    expect(gs.current).toBe(States.GAME_OVER);
  });

  it('WIN -> PLAYING is invalid', () => {
    const gs = new GameState();
    gs.transition(States.PLAYING);
    gs.transition(States.WIN);
    const result = gs.transition(States.PLAYING);
    expect(result).toBe(false);
    expect(gs.current).toBe(States.WIN);
  });

  it('GAME_OVER -> PAUSED is invalid', () => {
    const gs = new GameState();
    gs.transition(States.PLAYING);
    gs.transition(States.GAME_OVER);
    const result = gs.transition(States.PAUSED);
    expect(result).toBe(false);
    expect(gs.current).toBe(States.GAME_OVER);
  });

  // ── Multi-step scenarios ────────────────────────────────

  it('full game lifecycle: ready -> playing -> paused -> playing -> win -> ready', () => {
    const gs = new GameState();
    expect(gs.transition(States.PLAYING)).toBe(true);
    expect(gs.transition(States.PAUSED)).toBe(true);
    expect(gs.transition(States.PLAYING)).toBe(true);
    expect(gs.transition(States.WIN)).toBe(true);
    expect(gs.transition(States.READY)).toBe(true);
    expect(gs.current).toBe(States.READY);
  });

  it('full game lifecycle: ready -> playing -> game_over -> ready -> playing', () => {
    const gs = new GameState();
    expect(gs.transition(States.PLAYING)).toBe(true);
    expect(gs.transition(States.GAME_OVER)).toBe(true);
    expect(gs.transition(States.READY)).toBe(true);
    expect(gs.transition(States.PLAYING)).toBe(true);
    expect(gs.isPlaying).toBe(true);
  });

  it('invalid transition does not alter state', () => {
    const gs = new GameState();
    gs.transition(States.PLAYING);
    gs.transition(States.PAUSED);
    // PAUSED -> GAME_OVER is invalid
    gs.transition(States.GAME_OVER);
    expect(gs.current).toBe(States.PAUSED);
  });
});

describe('States constants', () => {
  it('has all required state values', () => {
    expect(States.READY).toBe('ready');
    expect(States.PLAYING).toBe('playing');
    expect(States.PAUSED).toBe('paused');
    expect(States.GAME_OVER).toBe('gameOver');
    expect(States.WIN).toBe('win');
  });

  it('States object is frozen', () => {
    expect(() => { States.READY = 'modified'; }).toThrow();
  });
});

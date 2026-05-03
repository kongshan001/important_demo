/**
 * @fileoverview Tests for game state machine.
 */

import { describe, it, expect } from 'vitest';
import { createStateMachine } from '../src/state.js';
import { GameState } from '../src/config.js';

describe('state machine', () => {
  it('should start in READY state', () => {
    const sm = createStateMachine();
    expect(sm.getState()).toBe(GameState.READY);
  });

  it('should transition from READY to PLAYING', () => {
    const sm = createStateMachine();
    expect(sm.transition(GameState.PLAYING)).toBe(true);
    expect(sm.getState()).toBe(GameState.PLAYING);
  });

  it('should reject invalid transition from READY to GAME_OVER', () => {
    const sm = createStateMachine();
    expect(sm.transition(GameState.GAME_OVER)).toBe(false);
    expect(sm.getState()).toBe(GameState.READY);
  });

  it('should transition READY -> PLAYING -> PAUSED -> PLAYING', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    expect(sm.transition(GameState.PAUSED)).toBe(true);
    expect(sm.getState()).toBe(GameState.PAUSED);
    expect(sm.transition(GameState.PLAYING)).toBe(true);
    expect(sm.getState()).toBe(GameState.PLAYING);
  });

  it('should transition READY -> PLAYING -> GAME_OVER -> READY', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    expect(sm.transition(GameState.GAME_OVER)).toBe(true);
    expect(sm.getState()).toBe(GameState.GAME_OVER);
    expect(sm.transition(GameState.READY)).toBe(true);
    expect(sm.getState()).toBe(GameState.READY);
  });

  it('should transition READY -> PLAYING -> LEVEL_COMPLETE -> PLAYING', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    expect(sm.transition(GameState.LEVEL_COMPLETE)).toBe(true);
    expect(sm.getState()).toBe(GameState.LEVEL_COMPLETE);
    expect(sm.transition(GameState.PLAYING)).toBe(true);
  });

  it('should transition PLAYING -> RESPAWNING -> PLAYING', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    expect(sm.transition(GameState.RESPAWNING)).toBe(true);
    expect(sm.getState()).toBe(GameState.RESPAWNING);
    expect(sm.transition(GameState.PLAYING)).toBe(true);
  });

  it('should transition RESPAWNING -> GAME_OVER', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    sm.transition(GameState.RESPAWNING);
    expect(sm.transition(GameState.GAME_OVER)).toBe(true);
  });

  it('should notify listeners on state change', () => {
    const sm = createStateMachine();
    const changes = [];
    sm.onStateChange((newState, oldState) => {
      changes.push({ newState, oldState });
    });
    sm.transition(GameState.PLAYING);
    expect(changes.length).toBe(1);
    expect(changes[0]).toEqual({ newState: GameState.PLAYING, oldState: GameState.READY });
  });

  it('should reset to READY', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    sm.transition(GameState.GAME_OVER);
    sm.reset();
    expect(sm.getState()).toBe(GameState.READY);
  });

  describe('convenience methods', () => {
    it('isPlaying', () => {
      const sm = createStateMachine();
      expect(sm.isPlaying()).toBe(false);
      sm.transition(GameState.PLAYING);
      expect(sm.isPlaying()).toBe(true);
    });

    it('isPaused', () => {
      const sm = createStateMachine();
      sm.transition(GameState.PLAYING);
      sm.transition(GameState.PAUSED);
      expect(sm.isPaused()).toBe(true);
    });

    it('isGameOver', () => {
      const sm = createStateMachine();
      sm.transition(GameState.PLAYING);
      sm.transition(GameState.GAME_OVER);
      expect(sm.isGameOver()).toBe(true);
    });

    it('isReady', () => {
      const sm = createStateMachine();
      expect(sm.isReady()).toBe(true);
    });

    it('isLevelComplete', () => {
      const sm = createStateMachine();
      sm.transition(GameState.PLAYING);
      sm.transition(GameState.LEVEL_COMPLETE);
      expect(sm.isLevelComplete()).toBe(true);
    });

    it('isRespawning', () => {
      const sm = createStateMachine();
      sm.transition(GameState.PLAYING);
      sm.transition(GameState.RESPAWNING);
      expect(sm.isRespawning()).toBe(true);
    });
  });
});

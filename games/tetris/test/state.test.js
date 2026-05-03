/**
 * @fileoverview Unit tests for the game state machine.
 */

import { describe, it, expect } from 'vitest';
import { createStateMachine } from '../src/state.js';
import { GameState } from '../src/config.js';

describe('createStateMachine', () => {
  it('should start in WAITING state', () => {
    const sm = createStateMachine();
    expect(sm.getState()).toBe(GameState.WAITING);
  });

  it('should transition from WAITING to PLAYING', () => {
    const sm = createStateMachine();
    expect(sm.transition(GameState.PLAYING)).toBe(true);
    expect(sm.getState()).toBe(GameState.PLAYING);
  });

  it('should reject invalid transition from WAITING to PAUSED', () => {
    const sm = createStateMachine();
    expect(sm.transition(GameState.PAUSED)).toBe(false);
    expect(sm.getState()).toBe(GameState.WAITING);
  });

  it('should transition PLAYING -> PAUSED -> PLAYING', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    expect(sm.transition(GameState.PAUSED)).toBe(true);
    expect(sm.getState()).toBe(GameState.PAUSED);
    expect(sm.transition(GameState.PLAYING)).toBe(true);
    expect(sm.getState()).toBe(GameState.PLAYING);
  });

  it('should transition PLAYING -> GAME_OVER', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    expect(sm.transition(GameState.GAME_OVER)).toBe(true);
    expect(sm.getState()).toBe(GameState.GAME_OVER);
  });

  it('should transition GAME_OVER -> WAITING', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    sm.transition(GameState.GAME_OVER);
    expect(sm.transition(GameState.WAITING)).toBe(true);
    expect(sm.getState()).toBe(GameState.WAITING);
  });

  it('should reject unknown states', () => {
    const sm = createStateMachine();
    expect(sm.transition('UNKNOWN')).toBe(false);
  });

  it('should notify listeners on state change', () => {
    const sm = createStateMachine();
    const changes = [];
    sm.onStateChange((newState, oldState) => {
      changes.push({ newState, oldState });
    });
    sm.transition(GameState.PLAYING);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toEqual({ newState: GameState.PLAYING, oldState: GameState.WAITING });
  });

  it('reset should return to WAITING', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    sm.transition(GameState.GAME_OVER);
    sm.reset();
    expect(sm.getState()).toBe(GameState.WAITING);
  });

  describe('convenience methods', () => {
    it('isPlaying should return correct state', () => {
      const sm = createStateMachine();
      expect(sm.isPlaying()).toBe(false);
      sm.transition(GameState.PLAYING);
      expect(sm.isPlaying()).toBe(true);
    });

    it('isPaused should return correct state', () => {
      const sm = createStateMachine();
      sm.transition(GameState.PLAYING);
      sm.transition(GameState.PAUSED);
      expect(sm.isPaused()).toBe(true);
    });

    it('isGameOver should return correct state', () => {
      const sm = createStateMachine();
      sm.transition(GameState.PLAYING);
      sm.transition(GameState.GAME_OVER);
      expect(sm.isGameOver()).toBe(true);
    });

    it('isWaiting should return correct state', () => {
      const sm = createStateMachine();
      expect(sm.isWaiting()).toBe(true);
    });
  });

  it('should not notify on rejected transitions', () => {
    const sm = createStateMachine();
    const changes = [];
    sm.onStateChange(() => changes.push(1));
    sm.transition(GameState.PAUSED); // invalid
    expect(changes).toHaveLength(0);
  });
});

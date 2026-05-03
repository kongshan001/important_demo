/**
 * @fileoverview Tests for the game state machine.
 */
import { describe, it, expect } from 'vitest';
import { GAME_STATE } from '../src/config.js';
import { createStateMachine } from '../src/state.js';

describe('createStateMachine', () => {
  it('should start in LEVEL_SELECT state', () => {
    const sm = createStateMachine();
    expect(sm.getState()).toBe(GAME_STATE.LEVEL_SELECT);
    expect(sm.isLevelSelect()).toBe(true);
  });

  it('should transition from LEVEL_SELECT to PLAYING', () => {
    const sm = createStateMachine();
    expect(sm.transition(GAME_STATE.PLAYING)).toBe(true);
    expect(sm.isPlaying()).toBe(true);
  });

  it('should not allow invalid transitions', () => {
    const sm = createStateMachine();
    // Cannot go from LEVEL_SELECT directly to PAUSED
    expect(sm.transition(GAME_STATE.PAUSED)).toBe(false);
    expect(sm.isLevelSelect()).toBe(true);
  });

  it('should transition from PLAYING to LEVEL_COMPLETE', () => {
    const sm = createStateMachine();
    sm.transition(GAME_STATE.PLAYING);
    expect(sm.transition(GAME_STATE.LEVEL_COMPLETE)).toBe(true);
    expect(sm.isLevelComplete()).toBe(true);
  });

  it('should transition from PLAYING to PAUSED', () => {
    const sm = createStateMachine();
    sm.transition(GAME_STATE.PLAYING);
    expect(sm.transition(GAME_STATE.PAUSED)).toBe(true);
    expect(sm.isPaused()).toBe(true);
  });

  it('should transition from PAUSED to PLAYING', () => {
    const sm = createStateMachine();
    sm.transition(GAME_STATE.PLAYING);
    sm.transition(GAME_STATE.PAUSED);
    expect(sm.transition(GAME_STATE.PLAYING)).toBe(true);
    expect(sm.isPlaying()).toBe(true);
  });

  it('should transition from PLAYING to LEVEL_SELECT', () => {
    const sm = createStateMachine();
    sm.transition(GAME_STATE.PLAYING);
    expect(sm.transition(GAME_STATE.LEVEL_SELECT)).toBe(true);
    expect(sm.isLevelSelect()).toBe(true);
  });

  it('should transition from LEVEL_COMPLETE to LEVEL_SELECT', () => {
    const sm = createStateMachine();
    sm.transition(GAME_STATE.PLAYING);
    sm.transition(GAME_STATE.LEVEL_COMPLETE);
    expect(sm.transition(GAME_STATE.LEVEL_SELECT)).toBe(true);
  });

  it('should transition from LEVEL_COMPLETE to PLAYING', () => {
    const sm = createStateMachine();
    sm.transition(GAME_STATE.PLAYING);
    sm.transition(GAME_STATE.LEVEL_COMPLETE);
    expect(sm.transition(GAME_STATE.PLAYING)).toBe(true);
  });

  it('should reset to LEVEL_SELECT', () => {
    const sm = createStateMachine();
    sm.transition(GAME_STATE.PLAYING);
    sm.reset();
    expect(sm.getState()).toBe(GAME_STATE.LEVEL_SELECT);
  });

  it('should notify listeners on state change', () => {
    const sm = createStateMachine();
    const changes = [];
    sm.onStateChange((oldState, newState) => {
      changes.push({ old: oldState, new: newState });
    });

    sm.transition(GAME_STATE.PLAYING);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toEqual({
      old: GAME_STATE.LEVEL_SELECT,
      new: GAME_STATE.PLAYING,
    });
  });

  it('should support unsubscribing listeners', () => {
    const sm = createStateMachine();
    const changes = [];
    const unsub = sm.onStateChange((oldState, newState) => {
      changes.push({ old: oldState, new: newState });
    });

    unsub();
    sm.transition(GAME_STATE.PLAYING);
    expect(changes).toHaveLength(0);
  });

  it('should not notify on invalid transition', () => {
    const sm = createStateMachine();
    const changes = [];
    sm.onStateChange(() => changes.push(1));

    sm.transition(GAME_STATE.PAUSED); // Invalid from LEVEL_SELECT
    expect(changes).toHaveLength(0);
  });
});

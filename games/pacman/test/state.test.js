/**
 * @fileoverview Tests for game state machine.
 */

import { describe, it, expect } from 'vitest';
import { createStateMachine } from '../src/state.js';
import { GAME_STATE } from '../src/config.js';

describe('state machine', () => {
  it('should start in READY state', () => {
    const sm = createStateMachine();
    expect(sm.getState()).toBe(GAME_STATE.READY);
    expect(sm.isReady()).toBe(true);
  });

  it('should transition from READY to PLAYING', () => {
    const sm = createStateMachine();
    expect(sm.transition(GAME_STATE.PLAYING)).toBe(true);
    expect(sm.getState()).toBe(GAME_STATE.PLAYING);
  });

  it('should not allow invalid transition from READY', () => {
    const sm = createStateMachine();
    expect(sm.transition(GAME_STATE.GAME_OVER)).toBe(false);
    expect(sm.getState()).toBe(GAME_STATE.READY);
  });

  it('should transition PLAYING -> DYING -> READY', () => {
    const sm = createStateMachine();
    sm.transition(GAME_STATE.PLAYING);
    expect(sm.transition(GAME_STATE.DYING)).toBe(true);
    expect(sm.isDying()).toBe(true);
    expect(sm.transition(GAME_STATE.READY)).toBe(true);
    expect(sm.isReady()).toBe(true);
  });

  it('should transition PLAYING -> DYING -> GAME_OVER', () => {
    const sm = createStateMachine();
    sm.transition(GAME_STATE.PLAYING);
    sm.transition(GAME_STATE.DYING);
    expect(sm.transition(GAME_STATE.GAME_OVER)).toBe(true);
    expect(sm.isGameOver()).toBe(true);
  });

  it('should transition PLAYING -> PAUSED -> PLAYING', () => {
    const sm = createStateMachine();
    sm.transition(GAME_STATE.PLAYING);
    expect(sm.transition(GAME_STATE.PAUSED)).toBe(true);
    expect(sm.isPaused()).toBe(true);
    expect(sm.transition(GAME_STATE.PLAYING)).toBe(true);
    expect(sm.isPlaying()).toBe(true);
  });

  it('should transition PLAYING -> LEVEL_COMPLETE -> READY', () => {
    const sm = createStateMachine();
    sm.transition(GAME_STATE.PLAYING);
    expect(sm.transition(GAME_STATE.LEVEL_COMPLETE)).toBe(true);
    expect(sm.isLevelComplete()).toBe(true);
    expect(sm.transition(GAME_STATE.READY)).toBe(true);
  });

  it('should transition GAME_OVER -> READY', () => {
    const sm = createStateMachine();
    sm.transition(GAME_STATE.PLAYING);
    sm.transition(GAME_STATE.DYING);
    sm.transition(GAME_STATE.GAME_OVER);
    expect(sm.transition(GAME_STATE.READY)).toBe(true);
  });

  it('should notify listeners on state change', () => {
    const sm = createStateMachine();
    const changes = [];
    sm.onStateChange((old, next) => changes.push({ old, next }));

    sm.transition(GAME_STATE.PLAYING);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toEqual({ old: GAME_STATE.READY, next: GAME_STATE.PLAYING });
  });

  it('should support unsubscribing listeners', () => {
    const sm = createStateMachine();
    const changes = [];
    const unsub = sm.onStateChange((old, next) => changes.push({ old, next }));
    unsub();
    sm.transition(GAME_STATE.PLAYING);
    expect(changes).toHaveLength(0);
  });

  it('should reset to READY state', () => {
    const sm = createStateMachine();
    sm.transition(GAME_STATE.PLAYING);
    sm.reset();
    expect(sm.getState()).toBe(GAME_STATE.READY);
  });

  it('should not allow PAUSED -> DYING', () => {
    const sm = createStateMachine();
    sm.transition(GAME_STATE.PLAYING);
    sm.transition(GAME_STATE.PAUSED);
    expect(sm.transition(GAME_STATE.DYING)).toBe(false);
  });
});

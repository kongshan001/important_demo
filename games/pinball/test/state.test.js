/**
 * @fileoverview Unit tests for state machine.
 */

import { describe, it, expect } from 'vitest';
import { createStateMachine } from '../src/state.js';
import { GameState } from '../src/config.js';

describe('createStateMachine', () => {
  it('starts in READY state', () => {
    const sm = createStateMachine();
    expect(sm.getState()).toBe(GameState.READY);
  });

  it('transitions from READY to PLAYING', () => {
    const sm = createStateMachine();
    expect(sm.transition(GameState.PLAYING)).toBe(true);
    expect(sm.getState()).toBe(GameState.PLAYING);
  });

  it('rejects invalid transition from READY', () => {
    const sm = createStateMachine();
    expect(sm.transition(GameState.PAUSED)).toBe(false);
    expect(sm.getState()).toBe(GameState.READY);
  });

  it('transitions from PLAYING to PAUSED', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    expect(sm.transition(GameState.PAUSED)).toBe(true);
    expect(sm.getState()).toBe(GameState.PAUSED);
  });

  it('transitions from PLAYING to GAME_OVER', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    expect(sm.transition(GameState.GAME_OVER)).toBe(true);
    expect(sm.getState()).toBe(GameState.GAME_OVER);
  });

  it('transitions from PLAYING to LEVEL_COMPLETE', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    expect(sm.transition(GameState.LEVEL_COMPLETE)).toBe(true);
    expect(sm.getState()).toBe(GameState.LEVEL_COMPLETE);
  });

  it('transitions from PAUSED back to PLAYING', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    sm.transition(GameState.PAUSED);
    expect(sm.transition(GameState.PLAYING)).toBe(true);
  });

  it('transitions from PAUSED to READY', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    sm.transition(GameState.PAUSED);
    expect(sm.transition(GameState.READY)).toBe(true);
  });

  it('transitions from GAME_OVER to READY', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    sm.transition(GameState.GAME_OVER);
    expect(sm.transition(GameState.READY)).toBe(true);
  });

  it('transitions from LEVEL_COMPLETE to PLAYING', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    sm.transition(GameState.LEVEL_COMPLETE);
    expect(sm.transition(GameState.PLAYING)).toBe(true);
  });

  it('rejects invalid state string', () => {
    const sm = createStateMachine();
    expect(sm.transition('INVALID')).toBe(false);
  });

  it('resets to READY', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    sm.transition(GameState.GAME_OVER);
    sm.reset();
    expect(sm.getState()).toBe(GameState.READY);
  });

  it('notifies listeners on state change', () => {
    const sm = createStateMachine();
    const changes = [];
    sm.onStateChange((newState, oldState) => {
      changes.push({ newState, oldState });
    });
    sm.transition(GameState.PLAYING);
    expect(changes.length).toBe(1);
    expect(changes[0].newState).toBe(GameState.PLAYING);
    expect(changes[0].oldState).toBe(GameState.READY);
  });

  it('does not notify on failed transition', () => {
    const sm = createStateMachine();
    const changes = [];
    sm.onStateChange(() => changes.push(1));
    sm.transition(GameState.PAUSED); // Invalid from READY
    expect(changes.length).toBe(0);
  });

  it('isPlaying returns correct value', () => {
    const sm = createStateMachine();
    expect(sm.isPlaying()).toBe(false);
    sm.transition(GameState.PLAYING);
    expect(sm.isPlaying()).toBe(true);
  });

  it('isPaused returns correct value', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    sm.transition(GameState.PAUSED);
    expect(sm.isPaused()).toBe(true);
  });

  it('isGameOver returns correct value', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    sm.transition(GameState.GAME_OVER);
    expect(sm.isGameOver()).toBe(true);
  });

  it('isReady returns correct value', () => {
    const sm = createStateMachine();
    expect(sm.isReady()).toBe(true);
    sm.transition(GameState.PLAYING);
    expect(sm.isReady()).toBe(false);
  });

  it('isLevelComplete returns correct value', () => {
    const sm = createStateMachine();
    sm.transition(GameState.PLAYING);
    sm.transition(GameState.LEVEL_COMPLETE);
    expect(sm.isLevelComplete()).toBe(true);
  });
});

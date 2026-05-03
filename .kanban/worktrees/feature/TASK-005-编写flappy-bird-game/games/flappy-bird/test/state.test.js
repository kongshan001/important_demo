/**
 * Unit tests for GameStateMachine - state transitions, callbacks, and validation.
 */
import { describe, it, expect, vi } from 'vitest';
import { GameStateMachine } from '../src/state.js';
import { STATE_WAITING, STATE_PLAYING, STATE_GAME_OVER } from '../src/config.js';

describe('GameStateMachine', () => {
  it('should start in WAITING state', () => {
    const fsm = new GameStateMachine();
    expect(fsm.state).toBe(STATE_WAITING);
  });

  it('should confirm current state with is()', () => {
    const fsm = new GameStateMachine();
    expect(fsm.is(STATE_WAITING)).toBe(true);
    expect(fsm.is(STATE_PLAYING)).toBe(false);
    expect(fsm.is(STATE_GAME_OVER)).toBe(false);
  });

  // --- Valid transitions ---

  it('should transition from WAITING to PLAYING', () => {
    const fsm = new GameStateMachine();
    const result = fsm.transition(STATE_PLAYING);
    expect(result).toBe(true);
    expect(fsm.state).toBe(STATE_PLAYING);
  });

  it('should transition from PLAYING to GAME_OVER', () => {
    const fsm = new GameStateMachine();
    fsm.transition(STATE_PLAYING);
    const result = fsm.transition(STATE_GAME_OVER);
    expect(result).toBe(true);
    expect(fsm.state).toBe(STATE_GAME_OVER);
  });

  it('should transition from GAME_OVER to WAITING', () => {
    const fsm = new GameStateMachine();
    fsm.transition(STATE_PLAYING);
    fsm.transition(STATE_GAME_OVER);
    const result = fsm.transition(STATE_WAITING);
    expect(result).toBe(true);
    expect(fsm.state).toBe(STATE_WAITING);
  });

  it('should complete a full state cycle', () => {
    const fsm = new GameStateMachine();
    fsm.transition(STATE_PLAYING);
    fsm.transition(STATE_GAME_OVER);
    fsm.transition(STATE_WAITING);
    expect(fsm.state).toBe(STATE_WAITING);
  });

  // --- Invalid transitions ---

  it('should reject transition from WAITING to GAME_OVER', () => {
    const fsm = new GameStateMachine();
    const result = fsm.transition(STATE_GAME_OVER);
    expect(result).toBe(false);
    expect(fsm.state).toBe(STATE_WAITING);
  });

  it('should reject transition from WAITING to WAITING (self-transition)', () => {
    const fsm = new GameStateMachine();
    const result = fsm.transition(STATE_WAITING);
    expect(result).toBe(false);
    expect(fsm.state).toBe(STATE_WAITING);
  });

  it('should reject transition from PLAYING to WAITING', () => {
    const fsm = new GameStateMachine();
    fsm.transition(STATE_PLAYING);
    const result = fsm.transition(STATE_WAITING);
    expect(result).toBe(false);
    expect(fsm.state).toBe(STATE_PLAYING);
  });

  it('should reject transition from PLAYING to PLAYING (self-transition)', () => {
    const fsm = new GameStateMachine();
    fsm.transition(STATE_PLAYING);
    const result = fsm.transition(STATE_PLAYING);
    expect(result).toBe(false);
    expect(fsm.state).toBe(STATE_PLAYING);
  });

  it('should reject transition from GAME_OVER to PLAYING', () => {
    const fsm = new GameStateMachine();
    fsm.transition(STATE_PLAYING);
    fsm.transition(STATE_GAME_OVER);
    const result = fsm.transition(STATE_PLAYING);
    expect(result).toBe(false);
    expect(fsm.state).toBe(STATE_GAME_OVER);
  });

  it('should reject transition from GAME_OVER to GAME_OVER (self-transition)', () => {
    const fsm = new GameStateMachine();
    fsm.transition(STATE_PLAYING);
    fsm.transition(STATE_GAME_OVER);
    const result = fsm.transition(STATE_GAME_OVER);
    expect(result).toBe(false);
    expect(fsm.state).toBe(STATE_GAME_OVER);
  });

  it('should reject transition to an unknown state string', () => {
    const fsm = new GameStateMachine();
    const result = fsm.transition('UNKNOWN_STATE');
    expect(result).toBe(false);
    expect(fsm.state).toBe(STATE_WAITING);
  });

  // --- onEnter callbacks ---

  it('should fire onEnter callback when entering a state', () => {
    const fsm = new GameStateMachine();
    const callback = vi.fn();
    fsm.onEnter(STATE_PLAYING, callback);
    fsm.transition(STATE_PLAYING);
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('should pass newState and oldState to onEnter callback', () => {
    const fsm = new GameStateMachine();
    const callback = vi.fn();
    fsm.onEnter(STATE_PLAYING, callback);
    fsm.transition(STATE_PLAYING);
    expect(callback).toHaveBeenCalledWith(STATE_PLAYING, STATE_WAITING);
  });

  it('should support multiple onEnter callbacks for the same state', () => {
    const fsm = new GameStateMachine();
    const cb1 = vi.fn();
    const cb2 = vi.fn();
    fsm.onEnter(STATE_PLAYING, cb1);
    fsm.onEnter(STATE_PLAYING, cb2);
    fsm.transition(STATE_PLAYING);
    expect(cb1).toHaveBeenCalledTimes(1);
    expect(cb2).toHaveBeenCalledTimes(1);
  });

  it('should not fire onEnter callback for a different state', () => {
    const fsm = new GameStateMachine();
    const callback = vi.fn();
    fsm.onEnter(STATE_GAME_OVER, callback);
    fsm.transition(STATE_PLAYING);
    expect(callback).not.toHaveBeenCalled();
  });

  it('should fire onEnter for GAME_OVER when transitioning from PLAYING', () => {
    const fsm = new GameStateMachine();
    const callback = vi.fn();
    fsm.onEnter(STATE_GAME_OVER, callback);
    fsm.transition(STATE_PLAYING);
    fsm.transition(STATE_GAME_OVER);
    expect(callback).toHaveBeenCalledWith(STATE_GAME_OVER, STATE_PLAYING);
  });

  // --- onExit callbacks ---

  it('should fire onExit callback when leaving a state', () => {
    const fsm = new GameStateMachine();
    const callback = vi.fn();
    fsm.onExit(STATE_WAITING, callback);
    fsm.transition(STATE_PLAYING);
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('should pass oldState and newState to onExit callback', () => {
    const fsm = new GameStateMachine();
    const callback = vi.fn();
    fsm.onExit(STATE_WAITING, callback);
    fsm.transition(STATE_PLAYING);
    expect(callback).toHaveBeenCalledWith(STATE_WAITING, STATE_PLAYING);
  });

  it('should support multiple onExit callbacks for the same state', () => {
    const fsm = new GameStateMachine();
    const cb1 = vi.fn();
    const cb2 = vi.fn();
    fsm.onExit(STATE_WAITING, cb1);
    fsm.onExit(STATE_WAITING, cb2);
    fsm.transition(STATE_PLAYING);
    expect(cb1).toHaveBeenCalledTimes(1);
    expect(cb2).toHaveBeenCalledTimes(1);
  });

  it('should not fire onExit callback for a different state', () => {
    const fsm = new GameStateMachine();
    const callback = vi.fn();
    fsm.onExit(STATE_PLAYING, callback);
    // Transitioning from WAITING to PLAYING, not from PLAYING
    fsm.transition(STATE_PLAYING);
    expect(callback).not.toHaveBeenCalled();
  });

  it('should fire onExit for PLAYING when transitioning to GAME_OVER', () => {
    const fsm = new GameStateMachine();
    const callback = vi.fn();
    fsm.onExit(STATE_PLAYING, callback);
    fsm.transition(STATE_PLAYING);
    fsm.transition(STATE_GAME_OVER);
    expect(callback).toHaveBeenCalledWith(STATE_PLAYING, STATE_GAME_OVER);
  });

  // --- Callbacks should NOT fire on invalid transitions ---

  it('should not fire onEnter or onExit callbacks on failed transition', () => {
    const fsm = new GameStateMachine();
    const enterCb = vi.fn();
    const exitCb = vi.fn();
    fsm.onEnter(STATE_GAME_OVER, enterCb);
    fsm.onExit(STATE_WAITING, exitCb);
    // Invalid: WAITING -> GAME_OVER
    fsm.transition(STATE_GAME_OVER);
    expect(enterCb).not.toHaveBeenCalled();
    expect(exitCb).not.toHaveBeenCalled();
  });

  // --- Callback order: exit fires before state change, enter fires after ---

  it('should fire onExit before onEnter during a transition', () => {
    const fsm = new GameStateMachine();
    const callOrder = [];
    fsm.onExit(STATE_WAITING, () => callOrder.push('exit'));
    fsm.onEnter(STATE_PLAYING, () => callOrder.push('enter'));
    fsm.transition(STATE_PLAYING);
    expect(callOrder).toEqual(['exit', 'enter']);
  });

  // --- reset ---

  it('should reset state to WAITING without firing callbacks', () => {
    const fsm = new GameStateMachine();
    const exitCb = vi.fn();
    const enterCb = vi.fn();
    fsm.onExit(STATE_WAITING, exitCb);
    fsm.onEnter(STATE_WAITING, enterCb);
    fsm.transition(STATE_PLAYING);
    fsm.transition(STATE_GAME_OVER);
    // Now in GAME_OVER state
    exitCb.mockClear();
    enterCb.mockClear();

    fsm.reset();
    expect(fsm.state).toBe(STATE_WAITING);
    expect(exitCb).not.toHaveBeenCalled();
    expect(enterCb).not.toHaveBeenCalled();
  });

  it('should allow full cycle after reset', () => {
    const fsm = new GameStateMachine();
    fsm.transition(STATE_PLAYING);
    fsm.transition(STATE_GAME_OVER);
    fsm.reset();
    expect(fsm.state).toBe(STATE_WAITING);
    // Can transition again
    expect(fsm.transition(STATE_PLAYING)).toBe(true);
    expect(fsm.state).toBe(STATE_PLAYING);
  });
});

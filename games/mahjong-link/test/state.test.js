import { describe, it, expect } from 'vitest';
import { createStateMachine } from '../src/state.js';
import { GAME_STATE } from '../src/config.js';

describe('state.js', () => {
  describe('createStateMachine', () => {
    it('should start with initial state', () => {
      const fsm = createStateMachine(GAME_STATE.READY);
      expect(fsm.getState()).toBe(GAME_STATE.READY);
    });

    it('should allow valid transition READY -> PLAYING', () => {
      const fsm = createStateMachine(GAME_STATE.READY);
      expect(fsm.transition(GAME_STATE.PLAYING)).toBe(true);
      expect(fsm.getState()).toBe(GAME_STATE.PLAYING);
    });

    it('should reject invalid transition READY -> PAUSED', () => {
      const fsm = createStateMachine(GAME_STATE.READY);
      expect(fsm.transition(GAME_STATE.PAUSED)).toBe(false);
      expect(fsm.getState()).toBe(GAME_STATE.READY);
    });

    it('should allow PLAYING -> PAUSED', () => {
      const fsm = createStateMachine(GAME_STATE.READY);
      fsm.transition(GAME_STATE.PLAYING);
      expect(fsm.transition(GAME_STATE.PAUSED)).toBe(true);
      expect(fsm.getState()).toBe(GAME_STATE.PAUSED);
    });

    it('should allow PAUSED -> PLAYING', () => {
      const fsm = createStateMachine(GAME_STATE.READY);
      fsm.transition(GAME_STATE.PLAYING);
      fsm.transition(GAME_STATE.PAUSED);
      expect(fsm.transition(GAME_STATE.PLAYING)).toBe(true);
    });

    it('should allow PLAYING -> GAME_OVER', () => {
      const fsm = createStateMachine(GAME_STATE.READY);
      fsm.transition(GAME_STATE.PLAYING);
      expect(fsm.transition(GAME_STATE.GAME_OVER)).toBe(true);
    });

    it('should allow PLAYING -> LEVEL_COMPLETE', () => {
      const fsm = createStateMachine(GAME_STATE.READY);
      fsm.transition(GAME_STATE.PLAYING);
      expect(fsm.transition(GAME_STATE.LEVEL_COMPLETE)).toBe(true);
    });

    it('should allow GAME_OVER -> READY', () => {
      const fsm = createStateMachine(GAME_STATE.READY);
      fsm.transition(GAME_STATE.PLAYING);
      fsm.transition(GAME_STATE.GAME_OVER);
      expect(fsm.transition(GAME_STATE.READY)).toBe(true);
    });

    it('should allow LEVEL_COMPLETE -> READY', () => {
      const fsm = createStateMachine(GAME_STATE.READY);
      fsm.transition(GAME_STATE.PLAYING);
      fsm.transition(GAME_STATE.LEVEL_COMPLETE);
      expect(fsm.transition(GAME_STATE.READY)).toBe(true);
    });

    it('should reject PLAYING -> READY', () => {
      const fsm = createStateMachine(GAME_STATE.READY);
      fsm.transition(GAME_STATE.PLAYING);
      expect(fsm.transition(GAME_STATE.READY)).toBe(false);
    });

    it('should support canTransition', () => {
      const fsm = createStateMachine(GAME_STATE.READY);
      expect(fsm.canTransition(GAME_STATE.PLAYING)).toBe(true);
      expect(fsm.canTransition(GAME_STATE.PAUSED)).toBe(false);
    });

    it('should call listeners on transition', () => {
      const fsm = createStateMachine(GAME_STATE.READY);
      const changes = [];
      fsm.onTransition((from, to) => changes.push({ from, to }));
      fsm.transition(GAME_STATE.PLAYING);
      expect(changes).toHaveLength(1);
      expect(changes[0]).toEqual({ from: GAME_STATE.READY, to: GAME_STATE.PLAYING });
    });

    it('should support unsubscribing listeners', () => {
      const fsm = createStateMachine(GAME_STATE.READY);
      const changes = [];
      const unsub = fsm.onTransition((from, to) => changes.push({ from, to }));
      unsub();
      fsm.transition(GAME_STATE.PLAYING);
      expect(changes).toHaveLength(0);
    });

    it('should support reset', () => {
      const fsm = createStateMachine(GAME_STATE.READY);
      fsm.transition(GAME_STATE.PLAYING);
      fsm.reset();
      expect(fsm.getState()).toBe(GAME_STATE.READY);
    });

    it('should support reset to specific state', () => {
      const fsm = createStateMachine(GAME_STATE.READY);
      fsm.reset(GAME_STATE.PLAYING);
      expect(fsm.getState()).toBe(GAME_STATE.PLAYING);
    });
  });
});

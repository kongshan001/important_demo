/**
 * Game State Machine Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { createGameState, transition, handleSpaceAction } from '../js/state.js';
import { GameState, BASE_INTERVAL } from '../js/config.js';

describe('createGameState', () => {
  it('returns an initial state of WAITING', () => {
    const gs = createGameState();
    expect(gs.state).toBe(GameState.WAITING);
  });

  it('returns score of 0', () => {
    const gs = createGameState();
    expect(gs.score).toBe(0);
  });

  it('returns level of 1', () => {
    const gs = createGameState();
    expect(gs.level).toBe(1);
  });

  it('returns foodEaten of 0', () => {
    const gs = createGameState();
    expect(gs.foodEaten).toBe(0);
  });

  it('returns moveInterval of BASE_INTERVAL', () => {
    const gs = createGameState();
    expect(gs.moveInterval).toBe(BASE_INTERVAL);
  });

  it('returns highScore of 0', () => {
    const gs = createGameState();
    expect(gs.highScore).toBe(0);
  });
});

describe('transition', () => {
  it('allows WAITING -> PLAYING', () => {
    expect(transition(GameState.WAITING, GameState.PLAYING)).toBe(GameState.PLAYING);
  });

  it('allows PLAYING -> PAUSED', () => {
    expect(transition(GameState.PLAYING, GameState.PAUSED)).toBe(GameState.PAUSED);
  });

  it('allows PAUSED -> PLAYING', () => {
    expect(transition(GameState.PAUSED, GameState.PLAYING)).toBe(GameState.PLAYING);
  });

  it('allows PLAYING -> GAME_OVER', () => {
    expect(transition(GameState.PLAYING, GameState.GAME_OVER)).toBe(GameState.GAME_OVER);
  });

  it('allows GAME_OVER -> PLAYING', () => {
    expect(transition(GameState.GAME_OVER, GameState.PLAYING)).toBe(GameState.PLAYING);
  });

  it('rejects WAITING -> PAUSED (invalid)', () => {
    expect(transition(GameState.WAITING, GameState.PAUSED)).toBe(GameState.WAITING);
  });

  it('rejects WAITING -> GAME_OVER (invalid)', () => {
    expect(transition(GameState.WAITING, GameState.GAME_OVER)).toBe(GameState.WAITING);
  });

  it('rejects PAUSED -> GAME_OVER (invalid)', () => {
    expect(transition(GameState.PAUSED, GameState.GAME_OVER)).toBe(GameState.PAUSED);
  });

  it('rejects GAME_OVER -> PAUSED (invalid)', () => {
    expect(transition(GameState.GAME_OVER, GameState.PAUSED)).toBe(GameState.GAME_OVER);
  });

  it('rejects GAME_OVER -> WAITING (invalid)', () => {
    expect(transition(GameState.GAME_OVER, GameState.WAITING)).toBe(GameState.GAME_OVER);
  });

  it('rejects PAUSED -> WAITING (invalid)', () => {
    expect(transition(GameState.PAUSED, GameState.WAITING)).toBe(GameState.PAUSED);
  });
});

describe('handleSpaceAction', () => {
  it('transitions WAITING -> PLAYING (start game)', () => {
    expect(handleSpaceAction(GameState.WAITING)).toBe(GameState.PLAYING);
  });

  it('transitions PLAYING -> PAUSED (pause)', () => {
    expect(handleSpaceAction(GameState.PLAYING)).toBe(GameState.PAUSED);
  });

  it('transitions PAUSED -> PLAYING (resume)', () => {
    expect(handleSpaceAction(GameState.PAUSED)).toBe(GameState.PLAYING);
  });

  it('transitions GAME_OVER -> PLAYING (restart)', () => {
    expect(handleSpaceAction(GameState.GAME_OVER)).toBe(GameState.PLAYING);
  });

  it('full cycle: WAITING -> PLAYING -> PAUSED -> PLAYING', () => {
    let state = GameState.WAITING;
    state = handleSpaceAction(state); // -> PLAYING
    expect(state).toBe(GameState.PLAYING);

    state = handleSpaceAction(state); // -> PAUSED
    expect(state).toBe(GameState.PAUSED);

    state = handleSpaceAction(state); // -> PLAYING
    expect(state).toBe(GameState.PLAYING);
  });

  it('full cycle including game over: WAITING -> PLAYING -> GAME_OVER -> PLAYING', () => {
    let state = GameState.WAITING;
    state = handleSpaceAction(state); // -> PLAYING
    state = transition(state, GameState.GAME_OVER); // -> GAME_OVER
    state = handleSpaceAction(state); // -> PLAYING
    expect(state).toBe(GameState.PLAYING);
  });
});

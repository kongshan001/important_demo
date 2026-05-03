/**
 * state.js - Game state machine
 *
 * Finite states:  ready -> playing <-> paused -> gameover | win
 * All transitions are validated; illegal ones are ignored.
 */

export const States = Object.freeze({
  READY: 'ready',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAME_OVER: 'gameOver',
  WIN: 'win',
});

/**
 * Allowed transitions map: { from: Set<to> }
 */
const TRANSITIONS = {
  [States.READY]:     new Set([States.PLAYING]),
  [States.PLAYING]:   new Set([States.PAUSED, States.GAME_OVER, States.WIN, States.READY]),
  [States.PAUSED]:    new Set([States.PLAYING, States.READY]),
  [States.GAME_OVER]: new Set([States.READY]),
  [States.WIN]:       new Set([States.READY]),
};

export class GameState {
  constructor() {
    this.current = States.READY;
  }

  /**
   * Attempt a state transition.
   * @param {string} to - target state
   * @returns {boolean} true if transition succeeded
   */
  transition(to) {
    if (TRANSITIONS[this.current] && TRANSITIONS[this.current].has(to)) {
      this.current = to;
      return true;
    }
    return false;
  }

  /** Convenience checkers */
  get isReady()    { return this.current === States.READY; }
  get isPlaying()  { return this.current === States.PLAYING; }
  get isPaused()   { return this.current === States.PAUSED; }
  get isGameOver() { return this.current === States.GAME_OVER; }
  get isWin()      { return this.current === States.WIN; }
}

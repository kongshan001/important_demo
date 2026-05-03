import { describe, it, expect } from 'vitest';
import {
  createInitialState,
  selectTile,
  updateCombo,
  updateTimer,
  checkLevelComplete,
  useHint,
  shuffleRemaining,
  clearAnimations,
  getSnapshot,
} from '../src/core/gameState.js';
import { GAME_STATE, SCORE, RULE } from '../src/config.js';
import { findPath } from '../src/core/pathfinder.js';

function makeTestState() {
  // 2x2 grid: [1, 2] / [2, 1]
  return createInitialState(
    { rows: 2, cols: 2, patternCount: 2, timeLimit: 60, level: 1 },
    [[1, 2], [2, 1]]
  );
}

function makeOpenState() {
  // 1x4 grid: [1, 0, 0, 1] -- straight line connection
  return createInitialState(
    { rows: 1, cols: 4, patternCount: 1, timeLimit: 60, level: 1 },
    [[1, 0, 0, 1]]
  );
}

describe('gameState.js', () => {
  describe('createInitialState', () => {
    it('should create state with correct grid', () => {
      const state = makeTestState();
      expect(state.grid).toEqual([[1, 2], [2, 1]]);
      expect(state.level).toBe(1);
      expect(state.score).toBe(0);
      expect(state.combo).toBe(0);
      expect(state.selected).toBeNull();
      expect(state.timeLeft).toBe(60);
      expect(state.hintsLeft).toBe(RULE.MAX_HINTS);
      expect(state.shufflesLeft).toBe(RULE.MAX_SHUFFLES);
    });
  });

  describe('selectTile', () => {
    it('should select a tile', () => {
      const state = makeTestState();
      const next = selectTile(state, 0, 0);
      expect(next.selected).toEqual({ row: 0, col: 0 });
    });

    it('should deselect the same tile', () => {
      const state = makeTestState();
      const selected = selectTile(state, 0, 0);
      const deselected = selectTile(selected, 0, 0);
      expect(deselected.selected).toBeNull();
    });

    it('should not select empty tiles', () => {
      const state = makeOpenState();
      const next = selectTile(state, 0, 1);
      expect(next.selected).toBeNull();
    });

    it('should match two connectable tiles', () => {
      const state = makeOpenState();
      const selected = selectTile(state, 0, 0);
      const matched = selectTile(selected, 0, 3);
      expect(matched.selected).toBeNull();
      expect(matched.matchedPath).not.toBeNull();
      expect(matched.removingTiles).toEqual([{ row: 0, col: 0 }, { row: 0, col: 3 }]);
      expect(matched.score).toBe(SCORE.BASE_MATCH);
      expect(matched.grid[0][0]).toBe(0);
      expect(matched.grid[0][3]).toBe(0);
    });

    it('should select new tile if no match', () => {
      const state = makeTestState();
      // (0,0)=1 and (0,1)=2, different types, no match
      const selected = selectTile(state, 0, 0);
      const noMatch = selectTile(selected, 0, 1);
      expect(noMatch.selected).toEqual({ row: 0, col: 1 });
    });
  });

  describe('updateCombo', () => {
    it('should count down combo timer', () => {
      const state = { ...makeTestState(), combo: 1, comboTimer: 1000 };
      const next = updateCombo(state, 500);
      expect(next.comboTimer).toBe(500);
      expect(next.combo).toBe(1);
    });

    it('should reset combo when timer expires', () => {
      const state = { ...makeTestState(), combo: 3, comboTimer: 200 };
      const next = updateCombo(state, 300);
      expect(next.combo).toBe(0);
      expect(next.comboTimer).toBe(0);
    });

    it('should do nothing if no combo', () => {
      const state = makeTestState();
      const next = updateCombo(state, 1000);
      expect(next.combo).toBe(0);
    });
  });

  describe('updateTimer', () => {
    it('should count down the timer', () => {
      const state = makeTestState();
      const next = updateTimer(state, 1000);
      expect(next.timeLeft).toBeCloseTo(59, 1);
    });

    it('should trigger game over when time runs out', () => {
      const state = { ...makeTestState(), timeLeft: 0.5 };
      const next = updateTimer(state, 1000);
      expect(next.timeLeft).toBe(0);
      expect(next.gameState).toBe(GAME_STATE.GAME_OVER);
    });
  });

  describe('checkLevelComplete', () => {
    it('should detect empty grid as level complete', () => {
      const state = { ...makeTestState(), grid: [[0, 0], [0, 0]], timeLeft: 30 };
      const next = checkLevelComplete(state);
      expect(next.gameState).toBe(GAME_STATE.LEVEL_COMPLETE);
      expect(next.timeBonus).toBeGreaterThan(0);
    });

    it('should not trigger if grid has tiles', () => {
      const state = makeTestState();
      const next = checkLevelComplete(state);
      expect(next.gameState).toBe(GAME_STATE.PLAYING);
    });
  });

  describe('useHint', () => {
    it('should return hint highlight', () => {
      const state = makeOpenState();
      const next = useHint(state);
      expect(next.hintHighlight).not.toBeNull();
      expect(next.hintsLeft).toBe(RULE.MAX_HINTS - 1);
    });

    it('should not use hint when none left', () => {
      const state = { ...makeOpenState(), hintsLeft: 0 };
      const next = useHint(state);
      expect(next.hintsLeft).toBe(0);
      // hintHighlight stays as whatever it was (null from spread)
      expect(next.hintHighlight).toBeNull();
    });
  });

  describe('shuffleRemaining', () => {
    it('should shuffle and decrement count', () => {
      const state = makeTestState();
      const next = shuffleRemaining(state);
      expect(next.shufflesLeft).toBe(RULE.MAX_SHUFFLES - 1);
    });

    it('should not shuffle when none left', () => {
      const state = { ...makeTestState(), shufflesLeft: 0 };
      const next = shuffleRemaining(state);
      expect(next.shufflesLeft).toBe(0);
    });
  });

  describe('clearAnimations', () => {
    it('should clear matchedPath and removingTiles', () => {
      const state = {
        ...makeTestState(),
        matchedPath: [{ row: 0, col: 0 }, { row: 0, col: 3 }],
        removingTiles: [{ row: 0, col: 0 }, { row: 0, col: 3 }],
      };
      const next = clearAnimations(state);
      expect(next.matchedPath).toBeNull();
      expect(next.removingTiles).toBeNull();
    });
  });

  describe('getSnapshot', () => {
    it('should return a snapshot with all needed fields', () => {
      const state = makeTestState();
      const snap = getSnapshot(state);
      expect(snap).toHaveProperty('grid');
      expect(snap).toHaveProperty('rows');
      expect(snap).toHaveProperty('cols');
      expect(snap).toHaveProperty('selected');
      expect(snap).toHaveProperty('score');
      expect(snap).toHaveProperty('combo');
      expect(snap).toHaveProperty('level');
      expect(snap).toHaveProperty('timeLeft');
      expect(snap).toHaveProperty('hintsLeft');
      expect(snap).toHaveProperty('shufflesLeft');
      expect(snap).toHaveProperty('gameState');
    });
  });

  describe('combo scoring', () => {
    it('should give base score for first match', () => {
      const state = makeOpenState();
      const selected = selectTile(state, 0, 0);
      const matched = selectTile(selected, 0, 3);
      expect(matched.score).toBe(SCORE.BASE_MATCH);
      expect(matched.combo).toBe(1);
    });

    it('should give combo bonus for consecutive matches', () => {
      // Simulate second match with combo already active
      const grid = [[1, 0, 0, 1, 0, 0, 2, 2]];
      const state = createInitialState(
        { rows: 1, cols: 8, patternCount: 2, timeLimit: 60, level: 1 },
        grid
      );
      // First match
      const s1 = selectTile(state, 0, 0);
      const s2 = selectTile(s1, 0, 3);
      expect(s2.combo).toBe(1);
      // Simulate clear animation and second match
      const cleared = clearAnimations(s2);
      const s3 = selectTile(cleared, 0, 6);
      const s4 = selectTile(s3, 0, 7);
      expect(s4.combo).toBe(2);
      // Score should include combo bonus
      const expectedBonus = Math.floor(SCORE.BASE_MATCH * SCORE.COMBO_MULTIPLIER * 1);
      expect(s4.score).toBe(SCORE.BASE_MATCH * 2 + expectedBonus);
    });
  });
});

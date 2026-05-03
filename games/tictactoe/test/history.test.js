/**
 * @fileoverview Unit tests for the history (undo) module.
 */

import { describe, it, expect } from 'vitest';
import {
  createHistory,
  initHistory,
  pushSnapshot,
  undoBatch,
  undoSteps,
  canUndo,
  getHistoryLength,
  clearHistory,
} from '../src/core/history.js';
import { GAME_MODE } from '../src/config.js';

describe('history', () => {
  describe('createHistory', () => {
    it('should create an empty history', () => {
      const h = createHistory();
      expect(h.past).toEqual([]);
      expect(h.present).toBeNull();
    });
  });

  describe('initHistory', () => {
    it('should initialize with a snapshot', () => {
      const h = createHistory();
      const snapshot = { board: [null], player: 'X' };
      const initialized = initHistory(h, snapshot);
      expect(initialized.past).toEqual([]);
      expect(initialized.present).toEqual(snapshot);
    });

    it('should create a copy of the snapshot', () => {
      const h = createHistory();
      const snapshot = { board: [null] };
      const initialized = initHistory(h, snapshot);
      snapshot.board = ['X'];
      expect(initialized.present.board).toEqual([null]);
    });
  });

  describe('pushSnapshot', () => {
    it('should push the current present to past and set new present', () => {
      const h = initHistory(createHistory(), { step: 0 });
      const h2 = pushSnapshot(h, { step: 1 });
      expect(h2.past).toHaveLength(1);
      expect(h2.past[0]).toEqual({ step: 0 });
      expect(h2.present).toEqual({ step: 1 });
    });

    it('should accumulate multiple snapshots', () => {
      let h = initHistory(createHistory(), { step: 0 });
      h = pushSnapshot(h, { step: 1 });
      h = pushSnapshot(h, { step: 2 });
      h = pushSnapshot(h, { step: 3 });
      expect(h.past).toHaveLength(3);
      expect(h.present).toEqual({ step: 3 });
    });

    it('should not mutate previous history', () => {
      const h = initHistory(createHistory(), { step: 0 });
      const h2 = pushSnapshot(h, { step: 1 });
      expect(h.past).toHaveLength(0);
      expect(h2.past).toHaveLength(1);
    });
  });

  describe('undoSteps', () => {
    it('should undo 1 step', () => {
      let h = initHistory(createHistory(), { step: 0 });
      h = pushSnapshot(h, { step: 1 });
      const result = undoSteps(h, 1);
      expect(result.undone).toBe(true);
      expect(result.history.present).toEqual({ step: 0 });
      expect(result.history.past).toHaveLength(0);
    });

    it('should undo 2 steps', () => {
      let h = initHistory(createHistory(), { step: 0 });
      h = pushSnapshot(h, { step: 1 });
      h = pushSnapshot(h, { step: 2 });
      h = pushSnapshot(h, { step: 3 });
      const result = undoSteps(h, 2);
      expect(result.undone).toBe(true);
      expect(result.history.present).toEqual({ step: 1 });
      expect(result.history.past).toHaveLength(1);
    });

    it('should return undone false when no past', () => {
      const h = initHistory(createHistory(), { step: 0 });
      const result = undoSteps(h, 1);
      expect(result.undone).toBe(false);
      expect(result.history.present).toEqual({ step: 0 });
    });

    it('should undo as many as possible when steps exceed past length', () => {
      let h = initHistory(createHistory(), { step: 0 });
      h = pushSnapshot(h, { step: 1 });
      const result = undoSteps(h, 5);
      expect(result.undone).toBe(true);
      expect(result.history.present).toEqual({ step: 0 });
      expect(result.history.past).toHaveLength(0);
    });
  });

  describe('undoBatch', () => {
    it('should undo 2 steps in PVP mode', () => {
      let h = initHistory(createHistory(), { step: 0 });
      h = pushSnapshot(h, { step: 1 });
      h = pushSnapshot(h, { step: 2 });
      h = pushSnapshot(h, { step: 3 });
      const result = undoBatch(h, GAME_MODE.PVP);
      expect(result.undone).toBe(true);
      expect(result.history.present).toEqual({ step: 1 });
    });

    it('should undo 2 steps in AI mode', () => {
      let h = initHistory(createHistory(), { step: 0 });
      h = pushSnapshot(h, { step: 1 });
      h = pushSnapshot(h, { step: 2 });
      h = pushSnapshot(h, { step: 3 });
      const result = undoBatch(h, GAME_MODE.AI);
      expect(result.undone).toBe(true);
      expect(result.history.present).toEqual({ step: 1 });
    });
  });

  describe('canUndo', () => {
    it('should return false when no past', () => {
      const h = initHistory(createHistory(), { step: 0 });
      expect(canUndo(h, GAME_MODE.PVP)).toBe(false);
    });

    it('should return true when there is past', () => {
      let h = initHistory(createHistory(), { step: 0 });
      h = pushSnapshot(h, { step: 1 });
      expect(canUndo(h, GAME_MODE.PVP)).toBe(true);
      expect(canUndo(h, GAME_MODE.AI)).toBe(true);
    });
  });

  describe('getHistoryLength', () => {
    it('should return 0 for empty history', () => {
      const h = createHistory();
      expect(getHistoryLength(h)).toBe(0);
    });

    it('should return correct length after pushes', () => {
      let h = initHistory(createHistory(), { step: 0 });
      h = pushSnapshot(h, { step: 1 });
      h = pushSnapshot(h, { step: 2 });
      expect(getHistoryLength(h)).toBe(2);
    });
  });

  describe('clearHistory', () => {
    it('should clear all past but keep present', () => {
      let h = initHistory(createHistory(), { step: 0 });
      h = pushSnapshot(h, { step: 1 });
      h = pushSnapshot(h, { step: 2 });
      const cleared = clearHistory(h);
      expect(cleared.past).toEqual([]);
      expect(cleared.present).toEqual({ step: 2 });
    });
  });
});

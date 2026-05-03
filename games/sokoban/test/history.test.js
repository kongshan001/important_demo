/**
 * @fileoverview Tests for the undo/redo history system.
 */
import { describe, it, expect } from 'vitest';
import { createHistory } from '../src/core/history.js';

describe('createHistory', () => {
  it('should start with empty stacks', () => {
    const history = createHistory();
    expect(history.canUndo()).toBe(false);
    expect(history.canRedo()).toBe(false);
    expect(history.getSize()).toEqual({ undoCount: 0, redoCount: 0 });
  });

  it('should allow undo after pushing a state', () => {
    const history = createHistory();
    const state = { x: 1 };
    history.push(state);
    expect(history.canUndo()).toBe(true);
    expect(history.canRedo()).toBe(false);
  });

  it('should return the previous state on undo', () => {
    const history = createHistory();
    const state1 = { x: 1 };
    const state2 = { x: 2 };

    history.push(state1);
    history.push(state2);

    const result = history.undo();
    expect(result).toEqual({ x: 2 });
    expect(history.canUndo()).toBe(true);
  });

  it('should return null on undo when stack is empty', () => {
    const history = createHistory();
    expect(history.undo()).toBeNull();
  });

  it('should support redo after undo', () => {
    const history = createHistory();
    const state1 = { x: 1 };
    const state2 = { x: 2 };

    history.push(state1);
    history.push(state2);

    // undo with current state automatically pushes to redo
    history.undo(state2);

    expect(history.canRedo()).toBe(true);
    const redoResult = history.redo(state1);
    expect(redoResult).toEqual({ x: 2 });
  });

  it('should return null on redo when redo stack is empty', () => {
    const history = createHistory();
    expect(history.redo({ x: 1 })).toBeNull();
  });

  it('should clear redo stack on new push', () => {
    const history = createHistory();
    history.push({ x: 1 });
    history.push({ x: 2 });

    // undo with current state -- redo stack populated
    history.undo({ x: 2 });
    expect(history.canRedo()).toBe(true);

    // New push should clear redo
    history.push({ x: 3 });
    expect(history.canRedo()).toBe(false);
  });

  it('should clear both stacks', () => {
    const history = createHistory();
    history.push({ x: 1 });
    history.push({ x: 2 });
    history.clear();

    expect(history.canUndo()).toBe(false);
    expect(history.canRedo()).toBe(false);
    expect(history.getSize()).toEqual({ undoCount: 0, redoCount: 0 });
  });

  it('should respect maxSize limit', () => {
    const history = createHistory(3);
    history.push({ x: 1 });
    history.push({ x: 2 });
    history.push({ x: 3 });
    history.push({ x: 4 });

    expect(history.getSize().undoCount).toBe(3);
    // The oldest should be removed
    const result = history.undo();
    expect(result).toEqual({ x: 4 });
  });

  it('should deep-clone states to prevent mutation', () => {
    const history = createHistory();
    const original = { boxes: [{ x: 1, y: 2 }] };
    history.push(original);

    // Mutate original
    original.boxes[0].x = 99;

    const restored = history.undo();
    expect(restored.boxes[0].x).toBe(1);
  });

  it('should support full undo/redo round-trip with simplified API', () => {
    const history = createHistory();

    // Push states
    history.push({ x: 1 });
    history.push({ x: 2 });
    history.push({ x: 3 });

    // Undo with current state
    const prev1 = history.undo({ x: 3 });
    expect(prev1).toEqual({ x: 3 });
    expect(history.canUndo()).toBe(true);
    expect(history.canRedo()).toBe(true);

    // Undo again
    const prev2 = history.undo({ x: 2 });
    expect(prev2).toEqual({ x: 2 });
    expect(history.canUndo()).toBe(true);
    expect(history.canRedo()).toBe(true);

    // Redo with current state
    const next1 = history.redo({ x: 1 });
    expect(next1).toEqual({ x: 2 });
    expect(history.canUndo()).toBe(true);
    expect(history.canRedo()).toBe(true);

    // Redo again
    const next2 = history.redo({ x: 2 });
    expect(next2).toEqual({ x: 3 });
    expect(history.canRedo()).toBe(false);
  });

  it('should still support pushRedo for backward compatibility', () => {
    const history = createHistory();
    history.push({ x: 1 });
    history.push({ x: 2 });

    // Old-style: undo without passing state, then manually pushRedo
    const prev = history.undo();
    expect(prev).toEqual({ x: 2 });
    expect(history.canRedo()).toBe(false);

    history.pushRedo({ x: 2 });
    expect(history.canRedo()).toBe(true);

    const redoResult = history.redo({ x: 1 });
    expect(redoResult).toEqual({ x: 2 });
  });
});

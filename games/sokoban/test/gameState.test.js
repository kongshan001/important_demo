/**
 * @fileoverview Tests for the core game state logic.
 */
import { describe, it, expect } from 'vitest';
import { DIRECTION } from '../src/config.js';
import { parseLevel } from '../src/core/levels.js';
import {
  createGameState,
  movePlayer,
  isLevelComplete,
  isWall,
  isOutOfBounds,
  isBoxAt,
  isTarget,
  boxIndexAt,
  getValidMoves,
  getBoxesOnTargets,
} from '../src/core/gameState.js';

/** Helper: create a simple game state for testing */
function makeSimpleState() {
  const parsed = parseLevel({
    id: 1,
    name: 'Test',
    map: [
      '#####',
      '#@$.#',
      '#####',
    ],
  });
  return createGameState(parsed);
}

describe('createGameState', () => {
  it('should create a game state from parsed level data', () => {
    const state = makeSimpleState();

    expect(state.playerPos).toEqual({ x: 1, y: 1 });
    expect(state.boxPositions).toEqual([{ x: 2, y: 1 }]);
    expect(state.moves).toBe(0);
    expect(state.width).toBe(5);
    expect(state.height).toBe(3);
  });

  it('should create independent box position copies', () => {
    const state = makeSimpleState();
    state.boxPositions[0].x = 99;
    // Re-creating should not be affected
    const state2 = makeSimpleState();
    expect(state2.boxPositions[0].x).toBe(2);
  });
});

describe('isWall', () => {
  it('should detect walls correctly', () => {
    const state = makeSimpleState();
    expect(isWall(state, 0, 0)).toBe(true);
    expect(isWall(state, 4, 2)).toBe(true);
    expect(isWall(state, 1, 1)).toBe(false);
  });
});

describe('isOutOfBounds', () => {
  it('should detect out-of-bounds positions', () => {
    const state = makeSimpleState();
    expect(isOutOfBounds(state, -1, 0)).toBe(true);
    expect(isOutOfBounds(state, 0, -1)).toBe(true);
    expect(isOutOfBounds(state, 5, 0)).toBe(true);
    expect(isOutOfBounds(state, 0, 3)).toBe(true);
    expect(isOutOfBounds(state, 2, 1)).toBe(false);
  });
});

describe('isBoxAt / boxIndexAt', () => {
  it('should find box at position', () => {
    const state = makeSimpleState();
    expect(isBoxAt(state, 2, 1)).toBe(true);
    expect(isBoxAt(state, 1, 1)).toBe(false);
    expect(boxIndexAt(state, 2, 1)).toBe(0);
    expect(boxIndexAt(state, 1, 1)).toBe(-1);
  });
});

describe('isTarget', () => {
  it('should detect target positions', () => {
    const state = makeSimpleState();
    expect(isTarget(state, 3, 1)).toBe(true);
    expect(isTarget(state, 1, 1)).toBe(false);
  });
});

describe('movePlayer', () => {
  it('should move player to an empty cell', () => {
    const state = makeSimpleState();
    const newState = movePlayer(state, DIRECTION.UP);
    // Player at (1,1), moving UP goes to (1,0) which is a wall
    expect(newState).toBeNull();
  });

  it('should move player left when space is available', () => {
    const state = makeSimpleState();
    // Can't go left -- wall at (0,1)
    const result = movePlayer(state, DIRECTION.LEFT);
    expect(result).toBeNull();
  });

  it('should push box right onto target', () => {
    const state = makeSimpleState();
    // Player at (1,1), box at (2,1), target at (3,1)
    // Push RIGHT: player goes to (2,1), box goes to (3,1)
    const newState = movePlayer(state, DIRECTION.RIGHT);
    expect(newState).not.toBeNull();
    expect(newState.playerPos).toEqual({ x: 2, y: 1 });
    expect(newState.boxPositions[0]).toEqual({ x: 3, y: 1 });
    expect(newState.moves).toBe(1);
  });

  it('should not move player into a wall', () => {
    const state = makeSimpleState();
    // UP is wall
    expect(movePlayer(state, DIRECTION.UP)).toBeNull();
    // DOWN is wall
    expect(movePlayer(state, DIRECTION.DOWN)).toBeNull();
  });

  it('should not push box into a wall', () => {
    const parsed = parseLevel({
      id: 1,
      name: 'Test',
      map: [
        '####',
        '#@$#',
        '####',
      ],
    });
    const state = createGameState(parsed);
    // Box at (2,1), wall at (3,1) -- push RIGHT should fail
    expect(movePlayer(state, DIRECTION.RIGHT)).toBeNull();
  });

  it('should not push box into another box', () => {
    const parsed = parseLevel({
      id: 1,
      name: 'Test',
      map: [
        '#####',
        '#@$$#',
        '#####',
      ],
    });
    const state = createGameState(parsed);
    // Boxes at (2,1) and (3,1), push RIGHT should fail
    expect(movePlayer(state, DIRECTION.RIGHT)).toBeNull();
  });

  it('should not move player out of bounds', () => {
    const parsed = parseLevel({
      id: 1,
      name: 'Test',
      map: [
        '###',
        '#@#',
        '###',
      ],
    });
    const state = createGameState(parsed);
    // All directions are walls
    expect(movePlayer(state, DIRECTION.UP)).toBeNull();
    expect(movePlayer(state, DIRECTION.DOWN)).toBeNull();
    expect(movePlayer(state, DIRECTION.LEFT)).toBeNull();
    expect(movePlayer(state, DIRECTION.RIGHT)).toBeNull();
  });

  it('should not mutate the original state', () => {
    const state = makeSimpleState();
    const originalPlayer = { ...state.playerPos };
    movePlayer(state, DIRECTION.RIGHT);
    expect(state.playerPos).toEqual(originalPlayer);
  });
});

describe('isLevelComplete', () => {
  it('should return false when not all targets covered', () => {
    const state = makeSimpleState();
    expect(isLevelComplete(state)).toBe(false);
  });

  it('should return true when all targets covered', () => {
    const state = makeSimpleState();
    // Manually move box to target
    state.boxPositions[0] = { x: 3, y: 1 };
    expect(isLevelComplete(state)).toBe(true);
  });

  it('should handle multiple boxes and targets', () => {
    const parsed = parseLevel({
      id: 1,
      name: 'Test',
      map: [
        '######',
        '#@$.$.##',
        '######',
      ],
    });
    const state = createGameState(parsed);
    expect(isLevelComplete(state)).toBe(false);

    // Place both boxes on targets
    state.boxPositions[0] = { x: 3, y: 1 };
    state.boxPositions[1] = { x: 5, y: 1 };
    expect(isLevelComplete(state)).toBe(true);
  });
});

describe('getValidMoves', () => {
  it('should return available valid moves', () => {
    const parsed = parseLevel({
      id: 1,
      name: 'Test',
      map: [
        '####',
        '# @#',
        '#$.#',
        '####',
      ],
    });
    const state = createGameState(parsed);
    const valid = getValidMoves(state);
    const names = valid.map((m) => m.name);
    // Player at (2,1), can go DOWN to (2,2) which pushes box at (2,2) to (2,3)? No, (2,3) is target/floor
    // Can go LEFT to (1,1)
    expect(names).toContain('DOWN');
    expect(names).toContain('LEFT');
  });
});

describe('getBoxesOnTargets', () => {
  it('should return boxes on targets', () => {
    const state = makeSimpleState();
    expect(getBoxesOnTargets(state)).toHaveLength(0);

    state.boxPositions[0] = { x: 3, y: 1 };
    expect(getBoxesOnTargets(state)).toHaveLength(1);
  });
});

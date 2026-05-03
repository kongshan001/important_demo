/**
 * @fileoverview Core Sokoban game state and movement logic.
 * All functions are pure -- no side effects, no DOM dependencies.
 * State is represented as plain objects for easy snapshot/restore.
 */

import { DIRECTION } from '../config.js';

/**
 * Create initial game state from parsed level data.
 *
 * @param {object} parsedLevel - Output from parseLevel().
 * @returns {{ walls: Set<string>, targets: Set<string>, boxPositions: {x:number,y:number}[],
 *             playerPos: {x:number,y:number}, width: number, height: number, moves: number }}
 */
export function createGameState(parsedLevel) {
  return {
    walls: parsedLevel.walls,
    targets: parsedLevel.targets,
    boxPositions: parsedLevel.boxPositions.map((b) => ({ ...b })),
    playerPos: { ...parsedLevel.playerPos },
    width: parsedLevel.width,
    height: parsedLevel.height,
    moves: 0,
  };
}

/**
 * Check if a position is a wall.
 *
 * @param {object} state - Game state.
 * @param {number} x - Column.
 * @param {number} y - Row.
 * @returns {boolean}
 */
export function isWall(state, x, y) {
  return state.walls.has(`${x},${y}`);
}

/**
 * Check if a position is outside the map bounds or empty.
 *
 * @param {object} state - Game state.
 * @param {number} x - Column.
 * @param {number} y - Row.
 * @returns {boolean}
 */
export function isOutOfBounds(state, x, y) {
  return x < 0 || y < 0 || x >= state.width || y >= state.height;
}

/**
 * Find the index of a box at a given position, or -1 if none.
 *
 * @param {object} state - Game state.
 * @param {number} x - Column.
 * @param {number} y - Row.
 * @returns {number}
 */
export function boxIndexAt(state, x, y) {
  return state.boxPositions.findIndex((b) => b.x === x && b.y === y);
}

/**
 * Check if a box exists at a given position.
 *
 * @param {object} state - Game state.
 * @param {number} x - Column.
 * @param {number} y - Row.
 * @returns {boolean}
 */
export function isBoxAt(state, x, y) {
  return boxIndexAt(state, x, y) !== -1;
}

/**
 * Check if a position is a target.
 *
 * @param {object} state - Game state.
 * @param {number} x - Column.
 * @param {number} y - Row.
 * @returns {boolean}
 */
export function isTarget(state, x, y) {
  return state.targets.has(`${x},${y}`);
}

/**
 * Attempt to move the player in a direction. Returns a new state if the move
 * is valid, or null if the move is blocked.
 *
 * Movement rules:
 * 1. Player moves to the adjacent cell in the given direction.
 * 2. If the adjacent cell has a box, check the cell beyond the box.
 * 3. The box can be pushed if the cell beyond it is empty (not wall, not box, not out of bounds).
 * 4. If the player cannot move (wall, out of bounds, or blocked box), returns null.
 *
 * @param {object} state - Current game state.
 * @param {{x:number,y:number}} direction - Direction vector from DIRECTION constants.
 * @returns {object|null} New state after move, or null if invalid.
 */
export function movePlayer(state, direction) {
  const { x: dx, y: dy } = direction;
  const newPlayerX = state.playerPos.x + dx;
  const newPlayerY = state.playerPos.y + dy;

  // Check if new player position is out of bounds or a wall
  if (isOutOfBounds(state, newPlayerX, newPlayerY) || isWall(state, newPlayerX, newPlayerY)) {
    return null;
  }

  // Check if there is a box at the new player position
  const boxIdx = boxIndexAt(state, newPlayerX, newPlayerY);
  if (boxIdx !== -1) {
    // There is a box -- check if we can push it
    const beyondX = newPlayerX + dx;
    const beyondY = newPlayerY + dy;

    // Box cannot be pushed into wall, out of bounds, or another box
    if (
      isOutOfBounds(state, beyondX, beyondY) ||
      isWall(state, beyondX, beyondY) ||
      isBoxAt(state, beyondX, beyondY)
    ) {
      return null;
    }

    // Push the box
    const newBoxes = state.boxPositions.map((b, i) => {
      if (i === boxIdx) {
        return { x: beyondX, y: beyondY };
      }
      return { ...b };
    });

    return {
      ...state,
      playerPos: { x: newPlayerX, y: newPlayerY },
      boxPositions: newBoxes,
      moves: state.moves + 1,
    };
  }

  // No box -- player just moves
  return {
    ...state,
    playerPos: { x: newPlayerX, y: newPlayerY },
    boxPositions: state.boxPositions.map((b) => ({ ...b })),
    moves: state.moves + 1,
  };
}

/**
 * Check whether the level is complete (all targets covered by boxes).
 *
 * @param {object} state - Game state.
 * @returns {boolean}
 */
export function isLevelComplete(state) {
  for (const key of state.targets) {
    const [x, y] = key.split(',').map(Number);
    if (!isBoxAt(state, x, y)) {
      return false;
    }
  }
  return true;
}

/**
 * Get a list of valid move directions from the current state.
 *
 * @param {object} state - Game state.
 * @returns {Array<{name:string,direction:{x:number,y:number}}>}
 */
export function getValidMoves(state) {
  const dirs = [
    { name: 'UP', direction: DIRECTION.UP },
    { name: 'DOWN', direction: DIRECTION.DOWN },
    { name: 'LEFT', direction: DIRECTION.LEFT },
    { name: 'RIGHT', direction: DIRECTION.RIGHT },
  ];

  return dirs.filter((d) => movePlayer(state, d.direction) !== null);
}

/**
 * Get the positions of boxes that are currently on target positions.
 *
 * @param {object} state - Game state.
 * @returns {{x:number,y:number}[]}
 */
export function getBoxesOnTargets(state) {
  return state.boxPositions.filter((b) => state.targets.has(`${b.x},${b.y}`));
}

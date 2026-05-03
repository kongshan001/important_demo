/**
 * @fileoverview Alien formation management module.
 * All core functions are pure and immutable.
 */

import {
  ALIEN_ROWS,
  ALIEN_COLS,
  ALIEN_TYPES,
  ALIEN_H_PADDING,
  ALIEN_V_PADDING,
  ALIEN_DROP_DISTANCE,
  FORMATION_INITIAL_OFFSET_Y,
  FORMATION_STEP_X,
  FORMATION_SPEED_TABLE,
  CANVAS_WIDTH,
} from '../config.js';

/**
 * Determine which alien type occupies a given row.
 * @param {number} row - Row index (0 = top)
 * @returns {object} Alien type descriptor
 */
export function getAlienTypeForRow(row) {
  for (const type of ALIEN_TYPES) {
    if (row >= type.rowStart && row <= type.rowEnd) {
      return type;
    }
  }
  return ALIEN_TYPES[ALIEN_TYPES.length - 1];
}

/**
 * Create initial formation data for a given level.
 * @param {number} [level=1] - Current level (affects initial drop)
 * @returns {object} Formation: { aliens, direction, stepAccumulator, animFrame }
 */
export function createFormation(level = 1) {
  const aliens = [];
  for (let row = 0; row < ALIEN_ROWS; row++) {
    for (let col = 0; col < ALIEN_COLS; col++) {
      const type = getAlienTypeForRow(row);
      aliens.push({
        row,
        col,
        alive: true,
        type,
        // Screen position computed by getAlienScreenPosition
        x: 0,
        y: 0,
        width: type.width,
        height: type.height,
        score: type.score,
        color: type.color,
      });
    }
  }

  return {
    aliens,
    direction: 1, // 1 = right, -1 = left
    stepAccumulator: 0,
    animFrame: 0,
    offsetY: FORMATION_INITIAL_OFFSET_Y + (level - 1) * ALIEN_DROP_DISTANCE * 2,
  };
}

/**
 * Compute the total width occupied by the formation grid.
 * @returns {number}
 */
export function getFormationGridWidth() {
  const maxWidth = Math.max(...ALIEN_TYPES.map((t) => t.width));
  return ALIEN_COLS * (maxWidth + ALIEN_H_PADDING) - ALIEN_H_PADDING;
}

/**
 * Get the X offset to center the formation on the canvas.
 * @returns {number}
 */
export function getFormationCenterX() {
  return (CANVAS_WIDTH - getFormationGridWidth()) / 2;
}

/**
 * Calculate the screen position of a single alien based on its grid position.
 * @param {object} alien - Alien object with row, col, type
 * @param {number} offsetX - Horizontal offset of the formation
 * @param {number} offsetY - Vertical offset of the formation
 * @returns {{ x: number, y: number }}
 */
export function getAlienScreenPosition(alien, offsetX, offsetY) {
  const maxWidth = Math.max(...ALIEN_TYPES.map((t) => t.width));
  const maxHeight = Math.max(...ALIEN_TYPES.map((t) => t.height));
  const x = offsetX + alien.col * (maxWidth + ALIEN_H_PADDING) + (maxWidth - alien.width) / 2;
  const y = offsetY + alien.row * (maxHeight + ALIEN_V_PADDING) + (maxHeight - alien.height) / 2;
  return { x, y };
}

/**
 * Get all alive aliens from the formation.
 * @param {object} formation - Formation object
 * @returns {Array<object>}
 */
export function getAliveAliens(formation) {
  return formation.aliens.filter((a) => a.alive);
}

/**
 * Count alive aliens.
 * @param {object} formation - Formation object
 * @returns {number}
 */
export function countAliveAliens(formation) {
  return formation.aliens.filter((a) => a.alive).length;
}

/**
 * Get the formation movement interval based on alive count and base interval.
 * Fewer aliens = faster movement.
 * @param {object} formation - Formation object
 * @param {number} baseInterval - Base movement interval in ms
 * @returns {number} Adjusted interval in ms
 */
export function getFormationSpeed(formation, baseInterval) {
  const alive = countAliveAliens(formation);
  const total = ALIEN_ROWS * ALIEN_COLS;
  const ratio = alive / total;
  // Map ratio to speed table index
  const index = Math.min(
    FORMATION_SPEED_TABLE.length - 1,
    Math.floor((1 - ratio) * FORMATION_SPEED_TABLE.length)
  );
  const speedMultiplier = FORMATION_SPEED_TABLE[Math.max(0, index)];
  return baseInterval * speedMultiplier;
}

/**
 * Move the formation horizontally by one step and check boundaries.
 * Returns new formation state (immutable).
 * @param {object} formation - Current formation
 * @param {number} offsetX - Current horizontal offset
 * @returns {{ newFormation: object, newOffsetX: number, shouldDrop: boolean }}
 */
export function moveFormation(formation, offsetX) {
  const newOffsetX = offsetX + FORMATION_STEP_X * formation.direction;
  const aliveAliens = getAliveAliens(formation);

  if (aliveAliens.length === 0) {
    return { newFormation: formation, newOffsetX: offsetX, shouldDrop: false };
  }

  // Calculate bounds of alive aliens in new position
  let minX = Infinity;
  let maxX = -Infinity;
  for (const alien of aliveAliens) {
    const pos = getAlienScreenPosition(alien, newOffsetX, formation.offsetY);
    minX = Math.min(minX, pos.x);
    maxX = Math.max(maxX, pos.x + alien.width);
  }

  let shouldDrop = false;
  let finalOffsetX = newOffsetX;
  let newDirection = formation.direction;

  if (minX < 0 || maxX > CANVAS_WIDTH) {
    shouldDrop = true;
    // Revert horizontal move, will drop instead
    finalOffsetX = offsetX;
    newDirection = -formation.direction;
  }

  return {
    newFormation: {
      ...formation,
      direction: newDirection,
      animFrame: 1 - formation.animFrame,
    },
    newOffsetX: finalOffsetX,
    shouldDrop,
  };
}

/**
 * Drop the formation by one step (move down).
 * @param {object} formation - Current formation
 * @returns {object} New formation with updated offsetY
 */
export function dropFormation(formation) {
  return {
    ...formation,
    offsetY: formation.offsetY + ALIEN_DROP_DISTANCE,
  };
}

/**
 * Mark an alien as destroyed by its index in the aliens array.
 * Returns new formation (immutable).
 * @param {object} formation - Current formation
 * @param {number} index - Index in aliens array
 * @returns {object} New formation
 */
export function removeAlien(formation, index) {
  const newAliens = formation.aliens.map((a, i) =>
    i === index ? { ...a, alive: false } : a
  );
  return { ...formation, aliens: newAliens };
}

/**
 * Get bottom-row alive aliens (eligible to shoot).
 * For each column, the lowest alive alien is eligible.
 * @param {object} formation - Formation object
 * @returns {Array<{alien: object, index: number}>}
 */
export function getBottomRowAliens(formation) {
  const bottomAliens = {};
  formation.aliens.forEach((alien, index) => {
    if (!alien.alive) return;
    if (bottomAliens[alien.col] === undefined || alien.row > bottomAliens[alien.col].alien.row) {
      bottomAliens[alien.col] = { alien, index };
    }
  });
  return Object.values(bottomAliens);
}

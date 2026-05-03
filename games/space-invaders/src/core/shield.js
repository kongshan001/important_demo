/**
 * @fileoverview Shield (bunker) management module.
 * All functions are pure and immutable.
 */

import {
  SHIELD_COUNT,
  SHIELD_BLOCK_SIZE,
  SHIELD_PATTERN,
  SHIELD_Y_OFFSET,
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  SHIELD_DAMAGE_RADIUS,
} from '../config.js';

/**
 * Create a single shield with the classic pattern.
 * @param {number} x - Left position of the shield
 * @param {number} y - Top position of the shield
 * @returns {object} Shield object: { x, y, blocks }
 */
export function createShield(x, y) {
  // Deep-copy the pattern so each shield is independent
  const blocks = SHIELD_PATTERN.map((row) => [...row]);
  return { x, y, blocks };
}

/**
 * Create all shields evenly spaced across the canvas.
 * @param {number} [canvasWidth=CANVAS_WIDTH] - Canvas width
 * @param {number} [canvasHeight=CANVAS_HEIGHT] - Canvas height
 * @returns {Array<object>} Array of shield objects
 */
export function createShields(canvasWidth = CANVAS_WIDTH, canvasHeight = CANVAS_HEIGHT) {
  const shields = [];
  const patternWidth = SHIELD_PATTERN[0].length * SHIELD_BLOCK_SIZE;
  const totalShieldsWidth = SHIELD_COUNT * patternWidth;
  const gap = (canvasWidth - totalShieldsWidth) / (SHIELD_COUNT + 1);

  for (let i = 0; i < SHIELD_COUNT; i++) {
    const x = gap + i * (patternWidth + gap);
    const y = canvasHeight - SHIELD_Y_OFFSET;
    shields.push(createShield(x, y));
  }
  return shields;
}

/**
 * Damage a shield by removing blocks around a hit point.
 * Returns a new shield with the damaged blocks.
 * @param {object} shield - Current shield
 * @param {number} hitX - X coordinate of the hit (canvas space)
 * @param {number} hitY - Y coordinate of the hit (canvas space)
 * @param {number} [radius=SHIELD_DAMAGE_RADIUS] - Damage radius in blocks
 * @returns {object} New damaged shield
 */
export function damageShield(shield, hitX, hitY, radius = SHIELD_DAMAGE_RADIUS) {
  const newBlocks = shield.blocks.map((row) => [...row]);
  const centerCol = Math.floor((hitX - shield.x) / SHIELD_BLOCK_SIZE);
  const centerRow = Math.floor((hitY - shield.y) / SHIELD_BLOCK_SIZE);

  for (let dr = -radius; dr <= radius; dr++) {
    for (let dc = -radius; dc <= radius; dc++) {
      const r = centerRow + dr;
      const c = centerCol + dc;
      if (r >= 0 && r < newBlocks.length && c >= 0 && c < newBlocks[0].length) {
        // Only damage blocks within a circular radius
        if (dr * dr + dc * dc <= radius * radius + radius) {
          newBlocks[r][c] = 0;
        }
      }
    }
  }

  return { ...shield, blocks: newBlocks };
}

/**
 * Check if a shield is completely destroyed (no blocks remain).
 * @param {object} shield - Shield object
 * @returns {boolean}
 */
export function isShieldEmpty(shield) {
  for (const row of shield.blocks) {
    for (const cell of row) {
      if (cell === 1) return false;
    }
  }
  return true;
}

/**
 * Reset all shields to their initial state.
 * @param {number} [canvasWidth=CANVAS_WIDTH]
 * @param {number} [canvasHeight=CANVAS_HEIGHT]
 * @returns {Array<object>} Fresh array of shields
 */
export function resetShields(canvasWidth = CANVAS_WIDTH, canvasHeight = CANVAS_HEIGHT) {
  return createShields(canvasWidth, canvasHeight);
}

/**
 * Get the total block count remaining in a shield.
 * @param {object} shield - Shield object
 * @returns {number}
 */
export function getShieldBlockCount(shield) {
  let count = 0;
  for (const row of shield.blocks) {
    for (const cell of row) {
      if (cell === 1) count++;
    }
  }
  return count;
}

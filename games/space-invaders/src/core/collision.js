/**
 * @fileoverview Collision detection module using AABB.
 * All functions are pure with no side effects.
 */

/**
 * Check if two axis-aligned rectangles overlap.
 * Each rect must have: { x, y, width, height } where (x,y) is top-left.
 * @param {object} a - First rectangle
 * @param {object} b - Second rectangle
 * @returns {boolean}
 */
export function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

/**
 * Check if a bullet hits an alien.
 * @param {object} bullet - { x, y, width, height }
 * @param {object} alien - { x, y, width, height, alive }
 * @returns {boolean}
 */
export function bulletHitsAlien(bullet, alien) {
  if (!alien || !alien.alive) return false;
  return rectsOverlap(bullet, alien);
}

/**
 * Check if a bullet hits the player.
 * @param {object} bullet - { x, y, width, height }
 * @param {object} player - { x, y, width, height }
 * @returns {boolean}
 */
export function bulletHitsPlayer(bullet, player) {
  if (!bullet || !player) return false;
  return rectsOverlap(bullet, player);
}

/**
 * Check which shield blocks a bullet hits.
 * Returns array of { row, col } positions of hit blocks.
 * @param {object} bullet - { x, y, width, height }
 * @param {object} shield - { x, y, blocks: number[][] }
 * @param {number} blockSize - Size of each shield block
 * @returns {Array<{row: number, col: number}>}
 */
export function bulletHitsShield(bullet, shield, blockSize) {
  if (!bullet || !shield) return [];
  const hits = [];
  for (let row = 0; row < shield.blocks.length; row++) {
    for (let col = 0; col < shield.blocks[row].length; col++) {
      if (shield.blocks[row][col] === 0) continue;
      const blockRect = {
        x: shield.x + col * blockSize,
        y: shield.y + row * blockSize,
        width: blockSize,
        height: blockSize,
      };
      if (rectsOverlap(bullet, blockRect)) {
        hits.push({ row, col });
      }
    }
  }
  return hits;
}

/**
 * Check if an alien directly collides with the player.
 * @param {object} alien - { x, y, width, height, alive }
 * @param {object} player - { x, y, width, height }
 * @returns {boolean}
 */
export function alienHitsPlayer(alien, player) {
  if (!alien || !alien.alive) return false;
  return rectsOverlap(alien, player);
}

/**
 * Check if any alive alien has reached the bottom boundary.
 * @param {Array<object>} aliens - Array of alien objects with { y, height, alive }
 * @param {number} bottomY - Y coordinate of the bottom boundary
 * @returns {boolean}
 */
export function alienReachBottom(aliens, bottomY) {
  if (!aliens) return false;
  for (const alien of aliens) {
    if (alien.alive && alien.y + alien.height >= bottomY) {
      return true;
    }
  }
  return false;
}

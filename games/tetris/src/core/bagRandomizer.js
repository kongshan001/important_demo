/**
 * @fileoverview 7-bag random tetromino generator.
 * Each "bag" contains one of each of the 7 tetromino types, shuffled.
 * This ensures fair distribution of pieces.
 */

import { TETROMINO_TYPES } from './tetromino.js';

/**
 * Fisher-Yates shuffle (in-place).
 * @param {any[]} array - Array to shuffle
 * @returns {any[]} The same array, shuffled
 */
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

/**
 * Create a new 7-bag randomizer.
 * @param {function(): number} [randomFn=Math.random] - Optional random function for testing
 * @returns {{ next: () => string, peek: (count?: number) => string[], reset: () => void }}
 */
export function createBagRandomizer(randomFn = Math.random) {
  let currentBag = [];
  let nextBag = [];

  /**
   * Fill a bag with shuffled tetromino types.
   * @returns {string[]}
   */
  function fillBag() {
    const bag = [...TETROMINO_TYPES];
    // Use the provided random function for deterministic testing
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(randomFn() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    return bag;
  }

  // Initialize both bags
  nextBag = fillBag();

  /**
   * Ensure current bag has pieces available.
   */
  function ensureBag() {
    if (currentBag.length === 0) {
      currentBag = nextBag;
      nextBag = fillBag();
    }
  }

  return {
    /**
     * Get the next tetromino type.
     * @returns {string} A tetromino type character
     */
    next() {
      ensureBag();
      return currentBag.shift();
    },

    /**
     * Peek at upcoming pieces without consuming them.
     * @param {number} [count=1] - How many upcoming pieces to peek at
     * @returns {string[]} Array of upcoming tetromino types
     */
    peek(count = 1) {
      ensureBag();
      const available = [...currentBag, ...nextBag];
      return available.slice(0, count);
    },

    /**
     * Reset the randomizer to a fresh state.
     */
    reset() {
      currentBag = [];
      nextBag = fillBag();
    },
  };
}

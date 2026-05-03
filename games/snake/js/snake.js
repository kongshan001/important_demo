/**
 * Snake Logic Module
 *
 * Pure functions for snake creation, movement, collision detection,
 * and direction queueing. No DOM dependencies.
 *
 * @module snake
 */

'use strict';

import { COLS, ROWS, INITIAL_SNAKE_LENGTH, Direction, OPPOSITE } from './config.js';

/**
 * Create a new snake array positioned at the center of the grid, facing right.
 *
 * @param {number} cols - Number of grid columns.
 * @param {number} rows - Number of grid rows.
 * @param {number} initialLength - Number of segments.
 * @returns {{x: number, y: number}[]} Snake segment array with head at index 0.
 */
export function createSnake(cols, rows, initialLength) {
  const startX = Math.floor(cols / 2);
  const startY = Math.floor(rows / 2);
  const segments = [];
  for (let i = initialLength - 1; i >= 0; i--) {
    segments.push({ x: startX - i, y: startY });
  }
  return segments;
}

/**
 * Move the snake one cell forward and return the result.
 * This is a pure function: it does not mutate the input snake array.
 *
 * @param {{x: number, y: number}[]} snake - Current snake segments (head at index 0).
 * @param {string} direction - Direction key (e.g. 'UP', 'DOWN', 'LEFT', 'RIGHT').
 * @param {{x: number, y: number}} food - Current food position.
 * @param {number} cols - Grid columns.
 * @param {number} rows - Grid rows.
 * @returns {{snake: {x: number, y: number}[], ateFood: boolean, collision: boolean}}
 */
export function moveSnake(snake, direction, food, cols, rows) {
  const dir = Direction[direction];
  const head = snake[0];
  const newHead = {
    x: head.x + dir.dx,
    y: head.y + dir.dy,
  };

  // Check wall collision
  if (newHead.x < 0 || newHead.x >= cols || newHead.y < 0 || newHead.y >= rows) {
    return { snake, ateFood: false, collision: true };
  }

  // Check self collision (check against all segments except the tail that will move)
  for (let i = 0; i < snake.length - 1; i++) {
    if (snake[i].x === newHead.x && snake[i].y === newHead.y) {
      return { snake, ateFood: false, collision: true };
    }
  }

  // Build new snake array
  const newSnake = [newHead, ...snake];

  // Check food consumption
  const ateFood = newHead.x === food.x && newHead.y === food.y;

  if (!ateFood) {
    // Remove tail (snake moved without growing)
    newSnake.pop();
  }

  return { snake: newSnake, ateFood, collision: false };
}

/**
 * Attempt to queue a new direction, preventing 180-degree reversal.
 *
 * @param {string} currentDir - The current active direction key.
 * @param {string} nextDir - The currently queued direction key.
 * @param {string} newDir - The requested direction key.
 * @returns {string} The direction to use for the next move.
 */
export function queueDirection(currentDir, nextDir, newDir) {
  // Prevent reversal against the direction currently being executed
  if (OPPOSITE[newDir] === currentDir) {
    return nextDir;
  }
  return newDir;
}

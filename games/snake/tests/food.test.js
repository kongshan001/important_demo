/**
 * Food Generation Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { spawnFood } from '../js/food.js';
import { COLS, ROWS } from '../js/config.js';

describe('spawnFood', () => {
  it('generates food within valid grid coordinates', () => {
    const snake = [{ x: 5, y: 5 }];
    const food = spawnFood(snake, COLS, ROWS);

    expect(food).not.toBeNull();
    expect(food.x).toBeGreaterThanOrEqual(0);
    expect(food.x).toBeLessThan(COLS);
    expect(food.y).toBeGreaterThanOrEqual(0);
    expect(food.y).toBeLessThan(ROWS);
  });

  it('does not place food on a snake segment', () => {
    // Create a snake that occupies many cells
    const snake = [];
    for (let x = 0; x < COLS; x++) {
      for (let y = 0; y < ROWS - 1; y++) {
        snake.push({ x, y });
      }
    }
    // Only the last row is free
    const food = spawnFood(snake, COLS, ROWS);

    expect(food).not.toBeNull();
    expect(food.y).toBe(ROWS - 1);
  });

  it('returns null when the board is completely full', () => {
    const snake = [];
    for (let x = 0; x < COLS; x++) {
      for (let y = 0; y < ROWS; y++) {
        snake.push({ x, y });
      }
    }
    const food = spawnFood(snake, COLS, ROWS);

    expect(food).toBeNull();
  });

  it('does not modify the input snake array', () => {
    const snake = [{ x: 5, y: 5 }, { x: 4, y: 5 }];
    const original = snake.map(s => ({ ...s }));

    spawnFood(snake, COLS, ROWS);

    expect(snake).toEqual(original);
    expect(snake.length).toBe(original.length);
  });

  it('generates food when snake is empty', () => {
    const food = spawnFood([], COLS, ROWS);

    expect(food).not.toBeNull();
    expect(food.x).toBeGreaterThanOrEqual(0);
    expect(food.x).toBeLessThan(COLS);
    expect(food.y).toBeGreaterThanOrEqual(0);
    expect(food.y).toBeLessThan(ROWS);
  });

  it('generates food when only one cell is free', () => {
    const snake = [];
    for (let x = 0; x < COLS; x++) {
      for (let y = 0; y < ROWS; y++) {
        if (x === 3 && y === 7) continue; // leave one cell free
        snake.push({ x, y });
      }
    }
    const food = spawnFood(snake, COLS, ROWS);

    expect(food).not.toBeNull();
    expect(food).toEqual({ x: 3, y: 7 });
  });

  it('generates food with correct coordinate structure', () => {
    const food = spawnFood([], COLS, ROWS);

    expect(food).toHaveProperty('x');
    expect(food).toHaveProperty('y');
    expect(typeof food.x).toBe('number');
    expect(typeof food.y).toBe('number');
  });

  it('returns null when the board is completely full (all cells occupied)', () => {
    // Fill every single cell on a standard grid
    const snake = [];
    for (let x = 0; x < COLS; x++) {
      for (let y = 0; y < ROWS; y++) {
        snake.push({ x, y });
      }
    }
    const food = spawnFood(snake, COLS, ROWS);
    expect(food).toBeNull();
  });

  it('returns null on a 1x1 grid where the snake occupies the only cell', () => {
    const snake = [{ x: 0, y: 0 }];
    const food = spawnFood(snake, 1, 1);
    expect(food).toBeNull();
  });

  it('finds the single free cell on a mostly full board', () => {
    const snake = [];
    for (let x = 0; x < COLS; x++) {
      for (let y = 0; y < ROWS; y++) {
        if (x === 3 && y === 7) continue; // leave one cell free
        snake.push({ x, y });
      }
    }
    const food = spawnFood(snake, COLS, ROWS);

    expect(food).not.toBeNull();
    expect(food).toEqual({ x: 3, y: 7 });
  });

  it('returns the only cell when grid is 1x1 and snake is empty', () => {
    const food = spawnFood([], 1, 1);
    expect(food).not.toBeNull();
    expect(food).toEqual({ x: 0, y: 0 });
  });

  it('handles a small 2x2 grid correctly with partial occupancy', () => {
    const snake = [{ x: 0, y: 0 }, { x: 1, y: 0 }];
    const food = spawnFood(snake, 2, 2);
    expect(food).not.toBeNull();
    // Food must be one of the two free cells
    const validPositions = [{ x: 0, y: 1 }, { x: 1, y: 1 }];
    const isValid = validPositions.some(p => p.x === food.x && p.y === food.y);
    expect(isValid).toBe(true);
  });
});

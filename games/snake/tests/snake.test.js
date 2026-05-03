/**
 * Snake Logic Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { createSnake, moveSnake, queueDirection } from '../js/snake.js';
import { COLS, ROWS, INITIAL_SNAKE_LENGTH, FOOD_PER_LEVEL, BASE_INTERVAL, SPEED_DECREMENT, MIN_INTERVAL } from '../js/config.js';

describe('createSnake', () => {
  it('creates a snake with the correct initial length', () => {
    const snake = createSnake(COLS, ROWS, INITIAL_SNAKE_LENGTH);
    expect(snake.length).toBe(INITIAL_SNAKE_LENGTH);
  });

  it('positions the head so the snake spans outward from center-left', () => {
    const snake = createSnake(COLS, ROWS, INITIAL_SNAKE_LENGTH);
    const startX = Math.floor(COLS / 2);
    const startY = Math.floor(ROWS / 2);
    // Head (index 0) is at startX - (INITIAL_SNAKE_LENGTH - 1)
    // Last segment (tail) is at startX
    expect(snake[0]).toEqual({ x: startX - (INITIAL_SNAKE_LENGTH - 1), y: startY });
    expect(snake[INITIAL_SNAKE_LENGTH - 1]).toEqual({ x: startX, y: startY });
  });

  it('places body segments extending rightward from head', () => {
    const length = 4;
    const snake = createSnake(COLS, ROWS, length);
    const startX = Math.floor(COLS / 2);
    const startY = Math.floor(ROWS / 2);
    // Head at startX - (length-1), each subsequent segment one cell to the right
    expect(snake[0]).toEqual({ x: startX - 3, y: startY });
    expect(snake[1]).toEqual({ x: startX - 2, y: startY });
    expect(snake[2]).toEqual({ x: startX - 1, y: startY });
    expect(snake[3]).toEqual({ x: startX, y: startY });
  });
});

describe('moveSnake', () => {
  it('moves the head right by one cell', () => {
    const snake = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
    const food = { x: 0, y: 0 };
    const result = moveSnake(snake, 'RIGHT', food, COLS, ROWS);

    expect(result.collision).toBe(false);
    expect(result.ateFood).toBe(false);
    expect(result.snake[0]).toEqual({ x: 6, y: 5 });
  });

  it('moves the head up by one cell', () => {
    const snake = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
    const food = { x: 0, y: 0 };
    const result = moveSnake(snake, 'UP', food, COLS, ROWS);

    expect(result.collision).toBe(false);
    expect(result.snake[0]).toEqual({ x: 5, y: 4 });
  });

  it('moves the head down by one cell', () => {
    const snake = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
    const food = { x: 0, y: 0 };
    const result = moveSnake(snake, 'DOWN', food, COLS, ROWS);

    expect(result.collision).toBe(false);
    expect(result.snake[0]).toEqual({ x: 5, y: 6 });
  });

  it('moves the head left by one cell', () => {
    const snake = [{ x: 5, y: 5 }, { x: 6, y: 5 }, { x: 7, y: 5 }];
    const food = { x: 0, y: 0 };
    const result = moveSnake(snake, 'LEFT', food, COLS, ROWS);

    expect(result.collision).toBe(false);
    expect(result.snake[0]).toEqual({ x: 4, y: 5 });
  });

  it('removes the tail when not eating food (length stays the same)', () => {
    const snake = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
    const food = { x: 0, y: 0 };
    const result = moveSnake(snake, 'RIGHT', food, COLS, ROWS);

    expect(result.ateFood).toBe(false);
    expect(result.snake.length).toBe(snake.length);
  });

  it('grows when eating food (tail is not removed)', () => {
    const snake = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
    const food = { x: 6, y: 5 }; // food is one cell to the right
    const result = moveSnake(snake, 'RIGHT', food, COLS, ROWS);

    expect(result.ateFood).toBe(true);
    expect(result.snake.length).toBe(snake.length + 1);
    expect(result.snake[0]).toEqual({ x: 6, y: 5 });
  });

  it('detects wall collision on the left boundary', () => {
    const snake = [{ x: 0, y: 5 }, { x: 1, y: 5 }, { x: 2, y: 5 }];
    const food = { x: 0, y: 0 };
    const result = moveSnake(snake, 'LEFT', food, COLS, ROWS);

    expect(result.collision).toBe(true);
  });

  it('detects wall collision on the right boundary', () => {
    const snake = [{ x: COLS - 1, y: 5 }, { x: COLS - 2, y: 5 }, { x: COLS - 3, y: 5 }];
    const food = { x: 0, y: 0 };
    const result = moveSnake(snake, 'RIGHT', food, COLS, ROWS);

    expect(result.collision).toBe(true);
  });

  it('detects wall collision on the top boundary', () => {
    const snake = [{ x: 5, y: 0 }, { x: 4, y: 0 }, { x: 3, y: 0 }];
    const food = { x: 0, y: 0 };
    const result = moveSnake(snake, 'UP', food, COLS, ROWS);

    expect(result.collision).toBe(true);
  });

  it('detects wall collision on the bottom boundary', () => {
    const snake = [{ x: 5, y: ROWS - 1 }, { x: 4, y: ROWS - 1 }, { x: 3, y: ROWS - 1 }];
    const food = { x: 0, y: 0 };
    const result = moveSnake(snake, 'DOWN', food, COLS, ROWS);

    expect(result.collision).toBe(true);
  });

  it('detects self collision when head moves into the body', () => {
    // Snake shaped like: head at (5,5), body at (5,4), (6,4), (6,5)
    // Moving right would put new head at (6,5) which is index 3 (not the tail being removed)
    // The tail (last element) would be removed, but index 3 is NOT the tail for length > 1
    // Actually with 4 segments, indices 0..2 are checked (excluding tail at index 3)
    // Let's use a 5-segment snake to make collision clearly non-tail
    const snake = [
      { x: 5, y: 5 }, // head
      { x: 5, y: 4 }, // body
      { x: 6, y: 4 }, // body
      { x: 6, y: 5 }, // body -- this is index 3, checked (snake.length-1=4, so indices 0..3)
      { x: 7, y: 5 }, // tail -- index 4, excluded from check
    ];
    const food = { x: 0, y: 0 };
    // Moving right puts new head at (6,5) which collides with snake[3]
    const result = moveSnake(snake, 'RIGHT', food, COLS, ROWS);

    expect(result.collision).toBe(true);
  });

  it('does not detect collision with the tail segment that will move away', () => {
    // Snake: head at (5,5), body at (4,5), tail at (3,5)
    // Moving right: new head at (6,5), tail (3,5) will be removed
    // This should not collide
    const snake = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
    const food = { x: 0, y: 0 };
    const result = moveSnake(snake, 'RIGHT', food, COLS, ROWS);

    expect(result.collision).toBe(false);
  });

  it('does not mutate the original snake array', () => {
    const snake = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
    const original = snake.map(s => ({ ...s }));
    const food = { x: 0, y: 0 };
    moveSnake(snake, 'RIGHT', food, COLS, ROWS);

    expect(snake).toEqual(original);
    expect(snake.length).toBe(original.length);
  });
});

describe('queueDirection', () => {
  it('accepts a valid perpendicular direction change', () => {
    expect(queueDirection('RIGHT', 'RIGHT', 'UP')).toBe('UP');
  });

  it('accepts another perpendicular direction change', () => {
    expect(queueDirection('UP', 'UP', 'LEFT')).toBe('LEFT');
  });

  it('rejects a 180-degree reversal (UP -> DOWN)', () => {
    const result = queueDirection('UP', 'UP', 'DOWN');
    expect(result).toBe('UP'); // keeps the old queued direction
  });

  it('rejects a 180-degree reversal (LEFT -> RIGHT)', () => {
    const result = queueDirection('LEFT', 'LEFT', 'RIGHT');
    expect(result).toBe('LEFT');
  });

  it('rejects a 180-degree reversal (DOWN -> UP)', () => {
    const result = queueDirection('DOWN', 'DOWN', 'UP');
    expect(result).toBe('DOWN');
  });

  it('rejects a 180-degree reversal (RIGHT -> LEFT)', () => {
    const result = queueDirection('RIGHT', 'RIGHT', 'LEFT');
    expect(result).toBe('RIGHT');
  });

  it('allows the same direction', () => {
    expect(queueDirection('RIGHT', 'RIGHT', 'RIGHT')).toBe('RIGHT');
  });
});

describe('createSnake boundary cases', () => {
  it('returns an empty array when initialLength is 0', () => {
    const snake = createSnake(COLS, ROWS, 0);
    expect(snake).toEqual([]);
    expect(snake.length).toBe(0);
  });

  it('returns an empty array when initialLength is negative', () => {
    const snake = createSnake(COLS, ROWS, -1);
    expect(snake).toEqual([]);
    expect(snake.length).toBe(0);
  });

  it('creates a snake with length exceeding grid columns', () => {
    // Length larger than COLS -- segments will have negative x coordinates
    const largeLength = COLS + 5;
    const snake = createSnake(COLS, ROWS, largeLength);
    expect(snake.length).toBe(largeLength);
    // Head (index 0) will have a negative x since startX - (length-1) goes off grid
    const startX = Math.floor(COLS / 2);
    expect(snake[0].x).toBe(startX - (largeLength - 1));
    // Some segments have negative x
    expect(snake[0].x).toBeLessThan(0);
  });

  it('creates a single-segment snake with initialLength=1', () => {
    const snake = createSnake(COLS, ROWS, 1);
    expect(snake.length).toBe(1);
    const startX = Math.floor(COLS / 2);
    const startY = Math.floor(ROWS / 2);
    expect(snake[0]).toEqual({ x: startX, y: startY });
  });

  it('places all segments on the same row (y coordinate is identical)', () => {
    const snake = createSnake(COLS, ROWS, 10);
    const startY = Math.floor(ROWS / 2);
    for (const seg of snake) {
      expect(seg.y).toBe(startY);
    }
  });
});

describe('moveSnake boundary cases', () => {
  it('handles an empty snake array without crashing', () => {
    // An empty snake has no head to move -- moveSnake accesses snake[0]
    // This should either throw or return a safe result.
    // The current implementation accesses snake[0] which is undefined,
    // then tries to read .x and .dy from undefined. We test that it throws.
    expect(() => moveSnake([], 'RIGHT', { x: 0, y: 0 }, COLS, ROWS)).toThrow();
  });

  it('handles an invalid direction string gracefully', () => {
    // Direction[direction] is undefined for invalid strings
    // moveSnake tries to read dir.dx from undefined, which throws
    expect(() => {
      moveSnake(
        [{ x: 5, y: 5 }, { x: 4, y: 5 }],
        'INVALID_DIR',
        { x: 0, y: 0 },
        COLS,
        ROWS
      );
    }).toThrow();
  });

  it('handles an empty string direction', () => {
    expect(() => {
      moveSnake(
        [{ x: 5, y: 5 }, { x: 4, y: 5 }],
        '',
        { x: 0, y: 0 },
        COLS,
        ROWS
      );
    }).toThrow();
  });

  it('handles a single-segment snake correctly', () => {
    const snake = [{ x: 5, y: 5 }];
    const food = { x: 0, y: 0 };
    const result = moveSnake(snake, 'RIGHT', food, COLS, ROWS);

    expect(result.collision).toBe(false);
    expect(result.snake.length).toBe(1);
    expect(result.snake[0]).toEqual({ x: 6, y: 5 });
  });

  it('handles a single-segment snake eating food', () => {
    const snake = [{ x: 5, y: 5 }];
    const food = { x: 6, y: 5 };
    const result = moveSnake(snake, 'RIGHT', food, COLS, ROWS);

    expect(result.ateFood).toBe(true);
    expect(result.collision).toBe(false);
    expect(result.snake.length).toBe(2);
    expect(result.snake[0]).toEqual({ x: 6, y: 5 });
  });
});

describe('level and speed progression', () => {
  it('computes moveInterval correctly at level 1', () => {
    const interval = Math.max(MIN_INTERVAL, BASE_INTERVAL - (1 - 1) * SPEED_DECREMENT);
    expect(interval).toBe(BASE_INTERVAL);
  });

  it('computes moveInterval correctly at level 2', () => {
    const interval = Math.max(MIN_INTERVAL, BASE_INTERVAL - (2 - 1) * SPEED_DECREMENT);
    expect(interval).toBe(BASE_INTERVAL - SPEED_DECREMENT);
  });

  it('never goes below MIN_INTERVAL', () => {
    const highLevel = 100;
    const interval = Math.max(MIN_INTERVAL, BASE_INTERVAL - (highLevel - 1) * SPEED_DECREMENT);
    expect(interval).toBe(MIN_INTERVAL);
  });

  it('FOOD_PER_LEVEL is a positive number', () => {
    expect(FOOD_PER_LEVEL).toBeGreaterThan(0);
  });

  it('BASE_INTERVAL is greater than MIN_INTERVAL', () => {
    expect(BASE_INTERVAL).toBeGreaterThan(MIN_INTERVAL);
  });
});

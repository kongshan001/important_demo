/**
 * Integration Tests
 *
 * Tests the complete game flow by simulating the game loop using
 * pure logic modules (snake, food, state, config) together.
 * No DOM dependencies -- these tests verify cross-module interaction.
 *
 * Note: createSnake positions the head at the leftmost segment with the
 * body extending rightward, so the natural initial movement direction is LEFT.
 */

import { describe, it, expect } from 'vitest';
import {
  COLS, ROWS, INITIAL_SNAKE_LENGTH, FOOD_PER_LEVEL,
  BASE_INTERVAL, SPEED_DECREMENT, MIN_INTERVAL, POINTS_PER_FOOD,
  GameState,
} from '../js/config.js';
import { createSnake, moveSnake, queueDirection } from '../js/snake.js';
import { spawnFood } from '../js/food.js';
import { createGameState, transition, handleSpaceAction } from '../js/state.js';

/**
 * Simulate a single game tick (move + eat + collision logic),
 * similar to the tick() function in main.js but without DOM updates.
 *
 * Returns the updated state. The caller must capture all returned values
 * because gameState is mutated in place.
 */
function simulateTick(state) {
  state.currentDirection = state.nextDirection;
  const result = moveSnake(state.snake, state.currentDirection, state.food, COLS, ROWS);

  if (result.collision) {
    state.gameState.state = GameState.GAME_OVER;
    state.ateFood = false;
    return state;
  }

  state.snake = result.snake;

  if (result.ateFood) {
    state.ateFood = true;
    state.gameState.score += POINTS_PER_FOOD;
    state.gameState.foodEaten++;

    if (state.gameState.foodEaten >= FOOD_PER_LEVEL) {
      state.gameState.foodEaten = 0;
      state.gameState.level++;
      state.gameState.moveInterval = Math.max(
        MIN_INTERVAL,
        BASE_INTERVAL - (state.gameState.level - 1) * SPEED_DECREMENT
      );
    }

    state.food = spawnFood(state.snake, COLS, ROWS);
    if (state.food === null) {
      state.gameState.state = GameState.GAME_OVER;
    }
  } else {
    state.ateFood = false;
  }

  return state;
}

/**
 * Helper: run ticks until a condition is met or max iterations reached.
 */
function runTicksUntil(state, predicate, maxTicks) {
  maxTicks = maxTicks || COLS * ROWS;
  for (let i = 0; i < maxTicks; i++) {
    simulateTick(state);
    if (predicate(state)) return true;
  }
  return false;
}

describe('Integration: Full game flow', () => {
  it('completes a full game cycle: start -> eat food -> level up -> collision -> game over', () => {
    // 1. Initialize game state
    const gameState = createGameState();
    expect(gameState.state).toBe(GameState.WAITING);
    expect(gameState.score).toBe(0);
    expect(gameState.level).toBe(1);

    // 2. Start the game (WAITING -> PLAYING)
    gameState.state = handleSpaceAction(gameState.state);
    expect(gameState.state).toBe(GameState.PLAYING);

    // 3. Create snake and initial state
    const snake = createSnake(COLS, ROWS, INITIAL_SNAKE_LENGTH);
    // Head is at leftmost segment, body extends rightward.
    // Initial direction LEFT is the natural movement direction.
    const state = {
      gameState,
      snake,
      currentDirection: 'LEFT',
      nextDirection: 'LEFT',
      food: { x: snake[0].x - 1, y: snake[0].y },
      ateFood: false,
    };

    expect(state.snake.length).toBe(INITIAL_SNAKE_LENGTH);

    // 4. Eat one food item (placed directly in front of head, to the left)
    simulateTick(state);
    expect(state.ateFood).toBe(true);
    expect(gameState.score).toBe(POINTS_PER_FOOD);
    expect(gameState.foodEaten).toBe(1);
    expect(state.snake.length).toBe(INITIAL_SNAKE_LENGTH + 1);

    // 5. Continue eating food until level up
    for (let i = 1; i < FOOD_PER_LEVEL; i++) {
      // Place food directly in front of the current head
      state.food = { x: state.snake[0].x - 1, y: state.snake[0].y };
      simulateTick(state);
      expect(state.ateFood).toBe(true);
    }

    // After eating FOOD_PER_LEVEL items, level should increase
    expect(gameState.level).toBe(2);
    expect(gameState.foodEaten).toBe(0);
    expect(gameState.moveInterval).toBeLessThan(BASE_INTERVAL);

    // 6. Keep moving left until wall collision (game over)
    // Keep food far away so we don't eat it
    state.food = { x: COLS - 1, y: 0 };
    const hitWall = runTicksUntil(
      state,
      (s) => s.gameState.state === GameState.GAME_OVER,
      COLS * ROWS
    );

    expect(hitWall).toBe(true);
    expect(gameState.state).toBe(GameState.GAME_OVER);

    // 7. Restart the game (GAME_OVER -> PLAYING)
    gameState.state = handleSpaceAction(gameState.state);
    expect(gameState.state).toBe(GameState.PLAYING);
  });

  it('simulates direction changes with queueDirection', () => {
    const gameState = createGameState();
    gameState.state = GameState.PLAYING;

    const snake = createSnake(COLS, ROWS, INITIAL_SNAKE_LENGTH);
    const state = {
      gameState,
      snake,
      currentDirection: 'LEFT',
      nextDirection: 'LEFT',
      food: { x: 0, y: 0 }, // keep food out of the way
      ateFood: false,
    };

    // Move left a few times
    for (let i = 0; i < 3; i++) {
      simulateTick(state);
    }
    expect(gameState.state).toBe(GameState.PLAYING);

    // Change direction to DOWN (perpendicular to LEFT, allowed)
    state.nextDirection = queueDirection(state.currentDirection, state.nextDirection, 'DOWN');
    expect(state.nextDirection).toBe('DOWN');

    // Move down a few times
    for (let i = 0; i < 3; i++) {
      simulateTick(state);
    }
    expect(gameState.state).toBe(GameState.PLAYING);

    // Try to reverse to UP -- should be blocked
    const blockedDir = queueDirection(state.currentDirection, state.nextDirection, 'UP');
    expect(blockedDir).toBe('DOWN');

    // Change direction to RIGHT
    state.nextDirection = queueDirection(state.currentDirection, state.nextDirection, 'RIGHT');
    expect(state.nextDirection).toBe('RIGHT');

    // Move right a few times
    for (let i = 0; i < 3; i++) {
      simulateTick(state);
    }
    expect(gameState.state).toBe(GameState.PLAYING);
  });

  it('correctly accumulates score and advances multiple levels', () => {
    const gameState = createGameState();
    gameState.state = GameState.PLAYING;

    const snake = createSnake(COLS, ROWS, INITIAL_SNAKE_LENGTH);
    const state = {
      gameState,
      snake,
      currentDirection: 'LEFT',
      nextDirection: 'LEFT',
      food: { x: snake[0].x - 1, y: snake[0].y },
      ateFood: false,
    };

    // Direction deltas for food placement
    const deltas = {
      LEFT:  { dx: -1, dy: 0 },
      RIGHT: { dx: 1,  dy: 0 },
      UP:    { dx: 0,  dy: -1 },
      DOWN:  { dx: 0,  dy: 1 },
    };

    // Rotate through directions to avoid walls: LEFT -> DOWN -> RIGHT -> DOWN -> LEFT ...
    const directionSequence = ['LEFT', 'DOWN', 'RIGHT', 'DOWN'];
    let dirIndex = 0;

    // Eat food repeatedly to advance levels
    const totalFood = FOOD_PER_LEVEL * 3; // 15 food items
    for (let foodCount = 0; foodCount < totalFood; foodCount++) {
      const dir = directionSequence[dirIndex % directionSequence.length];
      const delta = deltas[dir];

      // Place food directly in front of the snake head in the current direction
      state.food = {
        x: state.snake[0].x + delta.dx,
        y: state.snake[0].y + delta.dy,
      };

      // Check if food would be in bounds; if not, switch to next direction
      if (state.food.x < 0 || state.food.x >= COLS || state.food.y < 0 || state.food.y >= ROWS) {
        dirIndex++;
        const newDir = directionSequence[dirIndex % directionSequence.length];
        const newDelta = deltas[newDir];
        state.food = {
          x: state.snake[0].x + newDelta.dx,
          y: state.snake[0].y + newDelta.dy,
        };
        state.nextDirection = queueDirection(state.currentDirection, state.nextDirection, newDir);
      }

      simulateTick(state);
      expect(state.ateFood).toBe(true);
      expect(gameState.score).toBe((foodCount + 1) * POINTS_PER_FOOD);

      // Switch direction every 5 food items (one level worth) to zigzag
      if ((foodCount + 1) % 5 === 0 && foodCount + 1 < totalFood) {
        dirIndex++;
        const nextDir = directionSequence[dirIndex % directionSequence.length];
        state.nextDirection = queueDirection(
          state.currentDirection,
          state.nextDirection,
          nextDir
        );
      }
    }

    // Should have advanced 3 levels
    expect(gameState.level).toBe(4);
    expect(gameState.moveInterval).toBe(
      Math.max(MIN_INTERVAL, BASE_INTERVAL - (4 - 1) * SPEED_DECREMENT)
    );
  });

  it('verifies state machine transitions match the game flow', () => {
    // WAITING -> PLAYING (start)
    let st = GameState.WAITING;
    st = handleSpaceAction(st);
    expect(st).toBe(GameState.PLAYING);

    // PLAYING -> PAUSED (pause)
    st = handleSpaceAction(st);
    expect(st).toBe(GameState.PAUSED);

    // PAUSED -> PLAYING (resume)
    st = handleSpaceAction(st);
    expect(st).toBe(GameState.PLAYING);

    // PLAYING -> GAME_OVER (collision detected)
    st = transition(st, GameState.GAME_OVER);
    expect(st).toBe(GameState.GAME_OVER);

    // GAME_OVER -> PLAYING (restart)
    st = handleSpaceAction(st);
    expect(st).toBe(GameState.PLAYING);
  });

  it('simulates pause and resume without losing game progress', () => {
    const gameState = createGameState();
    gameState.state = GameState.PLAYING;

    const snake = createSnake(COLS, ROWS, INITIAL_SNAKE_LENGTH);
    const state = {
      gameState,
      snake,
      currentDirection: 'LEFT',
      nextDirection: 'LEFT',
      food: { x: snake[0].x - 1, y: snake[0].y },
      ateFood: false,
    };

    // Eat one food
    simulateTick(state);
    expect(state.ateFood).toBe(true);

    const scoreBeforePause = gameState.score;
    const snakeLengthBeforePause = state.snake.length;
    expect(scoreBeforePause).toBe(POINTS_PER_FOOD);

    // Pause the game
    gameState.state = handleSpaceAction(gameState.state);
    expect(gameState.state).toBe(GameState.PAUSED);

    // Resume the game
    gameState.state = handleSpaceAction(gameState.state);
    expect(gameState.state).toBe(GameState.PLAYING);

    // Game state should be preserved after resume
    expect(gameState.score).toBe(scoreBeforePause);
    expect(state.snake.length).toBe(snakeLengthBeforePause);
    expect(gameState.level).toBe(1);
  });

  it('handles food spawning after each eat event', () => {
    let snake = createSnake(COLS, ROWS, INITIAL_SNAKE_LENGTH);

    // Spawn food, eat it, spawn again -- moving LEFT (natural direction)
    for (let i = 0; i < 5; i++) {
      let food = spawnFood(snake, COLS, ROWS);
      expect(food).not.toBeNull();

      // Verify food is not on the snake
      const onSnake = snake.some(s => s.x === food.x && s.y === food.y);
      expect(onSnake).toBe(false);

      // Move snake to eat the food
      // Determine the best direction to reach food
      const result = moveSnake(snake, 'LEFT', food, COLS, ROWS);
      if (!result.collision) {
        snake = result.snake;
      } else {
        // If LEFT causes collision, try another direction
        const result2 = moveSnake(snake, 'UP', food, COLS, ROWS);
        if (!result2.collision) {
          snake = result2.snake;
        }
      }
    }
  });
});

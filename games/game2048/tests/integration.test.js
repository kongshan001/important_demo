'use strict';

import { describe, it, expect, beforeEach } from 'vitest';
import { GameState, Direction, GRID_SIZE, WIN_VALUE } from '../js/config.js';
import { resetTileIdCounter } from '../js/tile.js';
import {
  createGameState,
  startGame,
  performMove,
  undo,
  isGameOver,
  hasWon,
  saveBestScore,
  loadBestScore,
} from '../js/state.js';
import { createEmptyGrid, spawnTile, moveGrid, canMove } from '../js/grid.js';

/**
 * Integration tests that simulate complete game scenarios
 * by exercising the full state + grid pipeline.
 */
describe('integration', () => {
  beforeEach(() => {
    resetTileIdCounter();
    localStorage.clear();
  });

  describe('complete game flow', () => {
    it('should start, move, merge, and accumulate score', () => {
      const state = createGameState();
      expect(state.status).toBe(GameState.IDLE);

      // Start the game
      startGame(state);
      expect(state.status).toBe(GameState.PLAYING);

      // Manually set up a controllable grid for deterministic testing
      const grid = createEmptyGrid();
      spawnTile(grid, 2, 0, 0);
      spawnTile(grid, 2, 0, 2);
      state.grid = grid;
      state.score = 0;

      // Move left: [2, _, 2, _] -> [4, _, _, _]
      const result = performMove(state, Direction.LEFT);
      expect(result.moved).toBe(true);
      expect(result.scoreGained).toBe(4);
      expect(state.score).toBe(4);

      // Verify a new tile was spawned
      let tileCount = 0;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (state.grid[r][c] !== null) tileCount++;
        }
      }
      // Merge produces 1 tile, spawn produces 1 tile = 2
      expect(tileCount).toBe(2);
    });

    it('should maintain score consistency across multiple moves', () => {
      const state = createGameState();
      startGame(state);

      // Set up a specific grid for a chain of merges
      const grid = createEmptyGrid();
      spawnTile(grid, 2, 0, 0);
      spawnTile(grid, 2, 0, 2);
      spawnTile(grid, 4, 1, 1);
      spawnTile(grid, 4, 1, 3);
      state.grid = grid;
      state.status = GameState.PLAYING;
      state.score = 0;

      // Move left: row 0 merges [2,_,2,_] -> [4,...], row 1 merges [_,4,_,4] -> [8,...]
      const result = performMove(state, Direction.LEFT);
      expect(result.moved).toBe(true);
      // Score should be 4 (from 2+2) + 8 (from 4+4) = 12
      expect(state.score).toBe(12);
    });
  });

  describe('win condition', () => {
    it('should detect when a tile reaches 2048', () => {
      const state = createGameState();
      startGame(state);

      // Place a 1024 pair that will merge to 2048
      const grid = createEmptyGrid();
      spawnTile(grid, 1024, 0, 0);
      spawnTile(grid, 1024, 0, 1);
      // Also fill the rest to prevent spawn from interfering
      spawnTile(grid, 2, 1, 0);
      spawnTile(grid, 4, 1, 1);
      state.grid = grid;
      state.status = GameState.PLAYING;
      state.score = 0;

      const result = performMove(state, Direction.LEFT);
      expect(result.won).toBe(true);
      expect(state.status).toBe(GameState.WON);
    });
  });

  describe('game over condition', () => {
    it('should detect game over when no moves are possible', () => {
      const state = createGameState();
      startGame(state);

      // Fill the grid with a pattern that has no possible merges
      const grid = createEmptyGrid();
      const layout = [
        [2, 4, 2, 4],
        [4, 2, 4, 2],
        [2, 4, 2, 4],
        [4, 2, 4, 2],
      ];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          spawnTile(grid, layout[r][c], r, c);
        }
      }
      state.grid = grid;
      state.status = GameState.PLAYING;

      // Try all directions
      let gameOverDetected = false;
      for (const dir of [Direction.LEFT, Direction.RIGHT, Direction.UP, Direction.DOWN]) {
        // Reset the grid each time since performMove modifies it
        state.grid = createEmptyGrid();
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 4; c++) {
            spawnTile(state.grid, layout[r][c], r, c);
          }
        }
        const result = performMove(state, dir);
        if (result.gameOver) gameOverDetected = true;
      }
      // All moves should fail, so none should trigger game over directly
      // But isGameOver should report true for this grid
      expect(isGameOver(grid)).toBe(true);
    });
  });

  describe('undo operation', () => {
    it('should restore grid and score after undo', () => {
      const state = createGameState();
      startGame(state);

      // Setup
      const grid = createEmptyGrid();
      spawnTile(grid, 2, 0, 0);
      spawnTile(grid, 2, 0, 2);
      state.grid = grid;
      state.status = GameState.PLAYING;
      state.score = 10;

      // Perform a move
      performMove(state, Direction.LEFT);
      expect(state.score).toBe(14); // 10 + 4

      // Undo
      const didUndo = undo(state);
      expect(didUndo).toBe(true);
      expect(state.score).toBe(10);
    });

    it('should only allow single-level undo', () => {
      const state = createGameState();
      startGame(state);

      const grid = createEmptyGrid();
      spawnTile(grid, 2, 0, 0);
      spawnTile(grid, 2, 0, 2);
      spawnTile(grid, 4, 1, 2);
      state.grid = grid;
      state.status = GameState.PLAYING;

      // Move 1
      performMove(state, Direction.LEFT);
      // Move 2
      performMove(state, Direction.RIGHT);
      // Undo should only go back one step
      undo(state);
      // Can't undo again
      const secondUndo = undo(state);
      expect(secondUndo).toBe(false);
    });
  });

  describe('score persistence', () => {
    it('should persist and load best score', () => {
      saveBestScore(9999);
      expect(loadBestScore()).toBe(9999);

      // Overwrite with higher score
      saveBestScore(12345);
      expect(loadBestScore()).toBe(12345);
    });

    it('should update best score when current score exceeds it', () => {
      const state = createGameState();
      state.bestScore = 100;
      state.score = 0;

      startGame(state);
      const grid = createEmptyGrid();
      spawnTile(grid, 2, 0, 0);
      spawnTile(grid, 2, 0, 2);
      state.grid = grid;
      state.status = GameState.PLAYING;

      performMove(state, Direction.LEFT);
      // Score should be updated; best score should be at least current score
      expect(state.score).toBe(4);
      expect(state.bestScore).toBeGreaterThanOrEqual(4);
    });
  });

  describe('multi-move grid state consistency', () => {
    it('should produce correct grid state after a sequence of moves', () => {
      // Start with known state
      const grid = createEmptyGrid();
      spawnTile(grid, 2, 0, 0);
      spawnTile(grid, 2, 0, 1);

      // Move left: [2, 2, _, _] -> [4, _, _, _]
      const r1 = moveGrid(grid, Direction.LEFT);
      expect(r1.grid[0][0].value).toBe(4);
      expect(r1.moved).toBe(true);

      // Now spawn a tile and move right
      spawnTile(r1.grid, 2, 0, 3);
      const r2 = moveGrid(r1.grid, Direction.RIGHT);
      expect(r2.grid[0][3].value).toBe(2); // spawned tile slides right
      expect(r2.grid[0][2].value).toBe(4); // the 4 slides right
    });
  });
});

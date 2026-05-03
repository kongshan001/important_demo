'use strict';

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GameState, Direction, GRID_SIZE, WIN_VALUE } from '../js/config.js';
import { resetTileIdCounter } from '../js/tile.js';
import {
  createGameState,
  startGame,
  performMove,
  canUndo,
  undo,
  isGameOver,
  hasWon,
  saveBestScore,
  loadBestScore,
  spawnRandomTile,
  continueAfterWin,
  pauseGame,
  resumeGame,
  togglePause,
} from '../js/state.js';
import { createEmptyGrid, spawnTile } from '../js/grid.js';

describe('state', () => {
  beforeEach(() => {
    resetTileIdCounter();
    localStorage.clear();
  });

  describe('createGameState', () => {
    it('should return initial state with IDLE status', () => {
      const state = createGameState();
      expect(state.status).toBe(GameState.IDLE);
    });

    it('should have score 0', () => {
      const state = createGameState();
      expect(state.score).toBe(0);
    });

    it('should have an empty grid', () => {
      const state = createGameState();
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          expect(state.grid[r][c]).toBeNull();
        }
      }
    });

    it('should have no previous state', () => {
      const state = createGameState();
      expect(state.previousState).toBeNull();
    });

    it('should not have won notified', () => {
      const state = createGameState();
      expect(state.wonNotified).toBe(false);
    });
  });

  describe('startGame', () => {
    it('should set status to PLAYING', () => {
      const state = createGameState();
      startGame(state);
      expect(state.status).toBe(GameState.PLAYING);
    });

    it('should reset score to 0', () => {
      const state = createGameState();
      state.score = 100;
      startGame(state);
      expect(state.score).toBe(0);
    });

    it('should place exactly two tiles on the grid', () => {
      const state = createGameState();
      startGame(state);
      let count = 0;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (state.grid[r][c] !== null) count++;
        }
      }
      expect(count).toBe(2);
    });

    it('should clear previous state', () => {
      const state = createGameState();
      state.previousState = { grid: null, score: 50 };
      startGame(state);
      expect(state.previousState).toBeNull();
    });
  });

  describe('performMove', () => {
    it('should not move when status is not PLAYING', () => {
      const state = createGameState();
      const result = performMove(state, Direction.LEFT);
      expect(result.moved).toBe(false);
    });

    it('should return moved=false when no tiles can move', () => {
      const state = createGameState();
      startGame(state);
      // Manually place tiles so they can't move left
      const grid = createEmptyGrid();
      spawnTile(grid, 2, 0, 0);
      spawnTile(grid, 4, 0, 1);
      state.grid = grid;
      state.status = GameState.PLAYING;
      const result = performMove(state, Direction.LEFT);
      expect(result.moved).toBe(false);
    });

    it('should update score on merge', () => {
      const state = createGameState();
      startGame(state);
      // Set up a scenario where we know a merge will happen
      const grid = createEmptyGrid();
      spawnTile(grid, 2, 0, 0);
      spawnTile(grid, 2, 0, 2);
      state.grid = grid;
      state.status = GameState.PLAYING;
      state.score = 0;

      const result = performMove(state, Direction.LEFT);
      expect(result.moved).toBe(true);
      expect(result.scoreGained).toBe(4);
      expect(state.score).toBe(4);
    });

    it('should spawn a new tile after a valid move', () => {
      const state = createGameState();
      startGame(state);
      const grid = createEmptyGrid();
      spawnTile(grid, 2, 0, 0);
      spawnTile(grid, 2, 0, 2);
      state.grid = grid;
      state.status = GameState.PLAYING;

      performMove(state, Direction.LEFT);

      // Count tiles: merge creates one, spawn creates one = 2
      let count = 0;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (state.grid[r][c] !== null) count++;
        }
      }
      expect(count).toBe(2);
    });

    it('should save previous state for undo', () => {
      const state = createGameState();
      startGame(state);
      const grid = createEmptyGrid();
      spawnTile(grid, 2, 0, 0);
      spawnTile(grid, 2, 0, 2);
      state.grid = grid;
      state.status = GameState.PLAYING;
      state.score = 0;

      const oldGrid = grid;
      performMove(state, Direction.LEFT);

      expect(state.previousState).not.toBeNull();
      expect(state.previousState.grid).toBe(oldGrid);
      expect(state.previousState.score).toBe(0);
    });

    it('should return empty mergedIds when no merge occurs', () => {
      const state = createGameState();
      startGame(state);
      const grid = createEmptyGrid();
      spawnTile(grid, 2, 0, 3);
      spawnTile(grid, 4, 1, 3);
      state.grid = grid;
      state.status = GameState.PLAYING;

      const result = performMove(state, Direction.LEFT);
      expect(result.moved).toBe(true);
      expect(result.mergedIds).toBeDefined();
      expect(result.mergedIds).toBeInstanceOf(Set);
      expect(result.mergedIds.size).toBe(0);
    });

    it('should return mergedIds containing IDs of merged tiles', () => {
      const state = createGameState();
      startGame(state);
      const grid = createEmptyGrid();
      spawnTile(grid, 2, 0, 0);
      spawnTile(grid, 2, 0, 2);
      state.grid = grid;
      state.status = GameState.PLAYING;
      state.score = 0;

      const result = performMove(state, Direction.LEFT);
      expect(result.moved).toBe(true);
      expect(result.mergedIds).toBeDefined();
      expect(result.mergedIds).toBeInstanceOf(Set);
      expect(result.mergedIds.size).toBe(1);

      // The merged tile is at grid[0][0] and its ID should be in mergedIds
      const mergedTile = state.grid[0][0];
      expect(mergedTile).not.toBeNull();
      expect(result.mergedIds.has(mergedTile.id)).toBe(true);
    });

    it('should return mergedIds with multiple entries for multiple merges', () => {
      const state = createGameState();
      startGame(state);
      const grid = createEmptyGrid();
      // Row 0: [2, 2, _, _] will merge left
      spawnTile(grid, 2, 0, 0);
      spawnTile(grid, 2, 0, 1);
      // Row 1: [4, 4, _, _] will merge left
      spawnTile(grid, 4, 1, 0);
      spawnTile(grid, 4, 1, 1);
      state.grid = grid;
      state.status = GameState.PLAYING;
      state.score = 0;

      const result = performMove(state, Direction.LEFT);
      expect(result.moved).toBe(true);
      expect(result.mergedIds.size).toBe(2);

      const merged0 = state.grid[0][0];
      const merged1 = state.grid[1][0];
      expect(result.mergedIds.has(merged0.id)).toBe(true);
      expect(result.mergedIds.has(merged1.id)).toBe(true);
    });

    it('should return mergedIds as empty Set when status is not PLAYING', () => {
      const state = createGameState();
      const result = performMove(state, Direction.LEFT);
      expect(result.mergedIds).toBeInstanceOf(Set);
      expect(result.mergedIds.size).toBe(0);
    });

    it('should return mergedIds as empty Set when move has no effect', () => {
      const state = createGameState();
      startGame(state);
      const grid = createEmptyGrid();
      spawnTile(grid, 2, 0, 0);
      spawnTile(grid, 4, 0, 1);
      state.grid = grid;
      state.status = GameState.PLAYING;

      const result = performMove(state, Direction.LEFT);
      expect(result.moved).toBe(false);
      expect(result.mergedIds).toBeInstanceOf(Set);
      expect(result.mergedIds.size).toBe(0);
    });
  });

  describe('undo', () => {
    it('should return false when no previous state', () => {
      const state = createGameState();
      startGame(state);
      expect(canUndo(state)).toBe(false);
      expect(undo(state)).toBe(false);
    });

    it('should restore grid and score after undo', () => {
      const state = createGameState();
      startGame(state);

      const grid = createEmptyGrid();
      spawnTile(grid, 2, 0, 0);
      spawnTile(grid, 2, 0, 2);
      state.grid = grid;
      state.status = GameState.PLAYING;
      state.score = 0;

      performMove(state, Direction.LEFT);
      expect(state.score).toBe(4);

      const didUndo = undo(state);
      expect(didUndo).toBe(true);
      expect(state.score).toBe(0);
    });

    it('should only allow one level of undo', () => {
      const state = createGameState();
      startGame(state);

      const grid = createEmptyGrid();
      spawnTile(grid, 2, 0, 0);
      spawnTile(grid, 2, 0, 2);
      state.grid = grid;
      state.status = GameState.PLAYING;

      performMove(state, Direction.LEFT);
      undo(state);
      expect(canUndo(state)).toBe(false);
    });
  });

  describe('isGameOver', () => {
    it('should return true when grid is full and no merges possible', () => {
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
      expect(isGameOver(grid)).toBe(true);
    });

    it('should return false when grid has empty cells', () => {
      const grid = createEmptyGrid();
      spawnTile(grid, 2, 0, 0);
      expect(isGameOver(grid)).toBe(false);
    });

    it('should return false when merges are possible', () => {
      const grid = createEmptyGrid();
      spawnTile(grid, 2, 0, 0);
      spawnTile(grid, 2, 0, 1);
      // Fill the rest
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if (grid[r][c] === null) spawnTile(grid, 4, r, c);
        }
      }
      expect(isGameOver(grid)).toBe(false);
    });
  });

  describe('hasWon', () => {
    it('should return true when a tile has the win value', () => {
      const grid = createEmptyGrid();
      spawnTile(grid, WIN_VALUE, 0, 0);
      expect(hasWon(grid)).toBe(true);
    });

    it('should return false when no tile has the win value', () => {
      const grid = createEmptyGrid();
      spawnTile(grid, 1024, 0, 0);
      expect(hasWon(grid)).toBe(false);
    });
  });

  describe('saveBestScore / loadBestScore', () => {
    it('should save and load a score from localStorage', () => {
      saveBestScore(4200);
      expect(loadBestScore()).toBe(4200);
    });

    it('should return 0 when no score is stored', () => {
      localStorage.clear();
      expect(loadBestScore()).toBe(0);
    });

    it('should handle localStorage errors gracefully', () => {
      const original = localStorage.setItem;
      localStorage.setItem = () => { throw new Error('quota exceeded'); };
      // Should not throw
      saveBestScore(100);
      localStorage.setItem = original;
    });
  });

  describe('continueAfterWin', () => {
    it('should set status from WON to PLAYING', () => {
      const state = createGameState();
      state.status = GameState.WON;
      continueAfterWin(state);
      expect(state.status).toBe(GameState.PLAYING);
    });

    it('should not change status if not WON', () => {
      const state = createGameState();
      state.status = GameState.IDLE;
      continueAfterWin(state);
      expect(state.status).toBe(GameState.IDLE);
    });
  });

  describe('pause / resume', () => {
    it('should toggle between PLAYING and PAUSED', () => {
      const state = createGameState();
      state.status = GameState.PLAYING;
      togglePause(state);
      expect(state.status).toBe(GameState.PAUSED);
      togglePause(state);
      expect(state.status).toBe(GameState.PLAYING);
    });

    it('should not pause if not PLAYING', () => {
      const state = createGameState();
      state.status = GameState.IDLE;
      pauseGame(state);
      expect(state.status).toBe(GameState.IDLE);
    });

    it('should not resume if not PAUSED', () => {
      const state = createGameState();
      state.status = GameState.IDLE;
      resumeGame(state);
      expect(state.status).toBe(GameState.IDLE);
    });
  });

  describe('spawnRandomTile', () => {
    it('should place a tile on an empty grid', () => {
      const grid = createEmptyGrid();
      const tile = spawnRandomTile(grid);
      expect(tile).not.toBeNull();
      expect(tile.value === 2 || tile.value === 4).toBe(true);
    });

    it('should return null on a full grid', () => {
      const grid = createEmptyGrid();
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          spawnTile(grid, 2, r, c);
        }
      }
      const tile = spawnRandomTile(grid);
      expect(tile).toBeNull();
    });
  });
});

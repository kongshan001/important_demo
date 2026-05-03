/**
 * @fileoverview Tests for maze data and parser module.
 */

import { describe, it, expect } from 'vitest';
import { parseMaze, isWall, isDot, isPowerPellet, getLevelMap, LEVEL_MAPS } from '../src/core/maze.js';
import { CELL } from '../src/config.js';

describe('maze', () => {
  describe('parseMaze', () => {
    it('should parse a simple maze correctly', () => {
      const data = [
        '#####',
        '#...#',
        '#o.P#',
        '#G..#',
        '#####',
      ];
      const result = parseMaze(data);

      expect(result.width).toBe(5);
      expect(result.height).toBe(5);
      expect(result.walls.size).toBeGreaterThan(0);
      expect(result.dots.size).toBeGreaterThan(0);
      expect(result.powerPellets.size).toBe(1);
      expect(result.playerStart).toEqual({ x: 3, y: 2 });
      expect(result.ghostStarts.length).toBe(1);
      expect(result.ghostStarts[0]).toEqual({ x: 1, y: 3 });
    });

    it('should parse level 1 map without errors', () => {
      const map = getLevelMap(1);
      const result = parseMaze(map);

      expect(result.width).toBe(28);
      expect(result.height).toBe(26);
      expect(result.walls.size).toBeGreaterThan(0);
      expect(result.dots.size).toBeGreaterThan(0);
      expect(result.powerPellets.size).toBe(4);
      expect(result.playerStart.x).toBeGreaterThan(0);
      expect(result.playerStart.y).toBeGreaterThan(0);
      expect(result.ghostStarts.length).toBe(4);
    });

    it('should parse level 2 map without errors', () => {
      const map = getLevelMap(2);
      const result = parseMaze(map);
      expect(result.width).toBe(28);
      expect(result.height).toBe(26);
    });

    it('should identify ghost door positions', () => {
      const map = getLevelMap(1);
      const result = parseMaze(map);
      expect(result.ghostDoorPositions.length).toBeGreaterThan(0);
    });

    it('should compute ghost house bounds', () => {
      const data = [
        '#####',
        '#GG.#',
        '#...#',
        '#####',
      ];
      const result = parseMaze(data);
      expect(result.ghostHouse.xMin).toBe(1);
      expect(result.ghostHouse.xMax).toBe(2);
      expect(result.ghostHouse.yMin).toBe(1);
      expect(result.ghostHouse.yMax).toBe(1);
    });

    it('should handle empty ghost house gracefully', () => {
      const data = [
        '#####',
        '#...#',
        '#####',
      ];
      const result = parseMaze(data);
      expect(result.ghostStarts).toEqual([]);
      expect(result.ghostHouse).toBeDefined();
    });
  });

  describe('isWall', () => {
    it('should return true for wall positions', () => {
      const walls = new Set(['0,0', '1,0', '2,0']);
      expect(isWall(walls, 0, 0)).toBe(true);
      expect(isWall(walls, 1, 0)).toBe(true);
    });

    it('should return false for non-wall positions', () => {
      const walls = new Set(['0,0']);
      expect(isWall(walls, 1, 1)).toBe(false);
    });
  });

  describe('isDot', () => {
    it('should return true for dot positions', () => {
      const dots = new Set(['1,1', '2,2']);
      expect(isDot(dots, 1, 1)).toBe(true);
    });

    it('should return false for non-dot positions', () => {
      const dots = new Set(['1,1']);
      expect(isDot(dots, 2, 2)).toBe(false);
    });
  });

  describe('isPowerPellet', () => {
    it('should return true for power pellet positions', () => {
      const pp = new Set(['0,3', '27,3']);
      expect(isPowerPellet(pp, 0, 3)).toBe(true);
      expect(isPowerPellet(pp, 27, 3)).toBe(true);
    });

    it('should return false for non-power-pellet positions', () => {
      const pp = new Set(['0,3']);
      expect(isPowerPellet(pp, 1, 1)).toBe(false);
    });
  });

  describe('getLevelMap', () => {
    it('should return level 1 for levelNum 1', () => {
      const map = getLevelMap(1);
      expect(map).toBe(LEVEL_MAPS[0]);
    });

    it('should wrap around for levels beyond available', () => {
      const map3 = getLevelMap(3);
      const map1 = getLevelMap(1);
      expect(map3).toEqual(map1);
    });
  });
});

/**
 * @fileoverview Tests for the levels module.
 */
import { describe, it, expect } from 'vitest';
import { LEVELS, parseLevel, isValidLevel } from '../src/core/levels.js';

describe('LEVELS data', () => {
  it('should have at least 5 levels', () => {
    expect(LEVELS.length).toBeGreaterThanOrEqual(5);
  });

  it('each level should have id, name, and map', () => {
    for (const level of LEVELS) {
      expect(level).toHaveProperty('id');
      expect(level).toHaveProperty('name');
      expect(level).toHaveProperty('map');
      expect(Array.isArray(level.map)).toBe(true);
      expect(level.map.length).toBeGreaterThan(0);
    }
  });
});

describe('parseLevel', () => {
  it('should parse a simple level correctly', () => {
    const levelData = {
      id: 1,
      name: 'Test',
      map: [
        '#####',
        '#@$.#',
        '#####',
      ],
    };

    const parsed = parseLevel(levelData);

    expect(parsed.id).toBe(1);
    expect(parsed.name).toBe('Test');
    expect(parsed.width).toBe(5);
    expect(parsed.height).toBe(3);
    expect(parsed.playerPos).toEqual({ x: 1, y: 1 });
    expect(parsed.boxPositions).toEqual([{ x: 2, y: 1 }]);
    expect(parsed.targets.has('3,1')).toBe(true);
    expect(parsed.walls.has('0,0')).toBe(true);
    expect(parsed.walls.has('4,2')).toBe(true);
    expect(parsed.floors.has('1,1')).toBe(true);
  });

  it('should parse player-on-target cell', () => {
    const levelData = {
      id: 1,
      name: 'Test',
      map: [
        '####',
        '#+.#',
        '####',
      ],
    };

    const parsed = parseLevel(levelData);
    expect(parsed.playerPos).toEqual({ x: 1, y: 1 });
    expect(parsed.targets.has('1,1')).toBe(true);
    expect(parsed.targets.has('2,1')).toBe(true);
  });

  it('should parse box-on-target cell', () => {
    const levelData = {
      id: 1,
      name: 'Test',
      map: [
        '####',
        '#*.#',
        '#@ #',
        '####',
      ],
    };

    const parsed = parseLevel(levelData);
    expect(parsed.boxPositions).toContainEqual({ x: 1, y: 1 });
    expect(parsed.targets.has('1,1')).toBe(true);
    expect(parsed.targets.has('2,1')).toBe(true);
  });

  it('should handle maps with different row lengths', () => {
    const levelData = {
      id: 1,
      name: 'Test',
      map: [
        '#####',
        '#  #',
        '###',
      ],
    };

    const parsed = parseLevel(levelData);
    expect(parsed.width).toBe(5);
    expect(parsed.height).toBe(3);
  });

  it('should parse all built-in levels without errors', () => {
    for (const level of LEVELS) {
      const parsed = parseLevel(level);
      expect(parsed.playerPos).not.toBeNull();
      expect(parsed.boxPositions.length).toBeGreaterThan(0);
      expect(parsed.targets.size).toBeGreaterThan(0);
    }
  });

  it('should have equal box count and target count for all levels', () => {
    for (const level of LEVELS) {
      const parsed = parseLevel(level);
      expect(parsed.boxPositions.length).toBe(parsed.targets.size);
    }
  });
});

describe('isValidLevel', () => {
  it('should return true for valid levels', () => {
    const parsed = parseLevel({
      id: 1,
      name: 'Test',
      map: ['#####', '#@$.#', '#####'],
    });
    expect(isValidLevel(parsed)).toBe(true);
  });

  it('should return false when player is missing', () => {
    const parsed = parseLevel({
      id: 1,
      name: 'Test',
      map: ['#####', '# $.#', '#####'],
    });
    expect(isValidLevel(parsed)).toBe(false);
  });

  it('should return false when box and target count mismatch', () => {
    const parsed = {
      playerPos: { x: 0, y: 0 },
      boxPositions: [{ x: 1, y: 1 }],
      targets: new Set(['2,2', '3,3']),
    };
    expect(isValidLevel(parsed)).toBe(false);
  });
});

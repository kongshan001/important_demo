/**
 * @fileoverview Unit tests for level manager.
 */

import { describe, it, expect } from 'vitest';
import { createLevelManager } from '../src/core/levels.js';

// Minimal test level definitions
const TEST_LEVELS = [
  {
    name: 'Test Level 1',
    bumpers: [
      { x: 150, y: 180, radius: 22, score: 100 },
      { x: 250, y: 180, radius: 22, score: 100 },
    ],
    slingshots: [
      {
        vertices: [
          { x: 50, y: 350 },
          { x: 100, y: 300 },
          { x: 100, y: 400 },
        ],
        score: 50,
      },
    ],
    walls: [
      { x: 0, y: 0, width: 400, height: 8 },
    ],
    targetScore: 3000,
  },
  {
    name: 'Test Level 2',
    bumpers: [
      { x: 200, y: 140, radius: 22, score: 100 },
      { x: 140, y: 220, radius: 22, score: 100 },
      { x: 260, y: 220, radius: 22, score: 100 },
    ],
    slingshots: [],
    walls: [
      { x: 0, y: 0, width: 400, height: 8 },
    ],
    targetScore: 8000,
  },
  {
    name: 'Test Level 3',
    bumpers: [
      { x: 120, y: 150, radius: 20, score: 100 },
      { x: 200, y: 130, radius: 26, score: 100 },
      { x: 280, y: 150, radius: 20, score: 100 },
    ],
    slingshots: [],
    walls: [
      { x: 0, y: 0, width: 400, height: 8 },
    ],
    targetScore: 15000,
  },
];

describe('createLevelManager', () => {
  it('starts at level 1', () => {
    const lm = createLevelManager({ levels: TEST_LEVELS });
    expect(lm.getCurrentLevelIndex()).toBe(0);
    expect(lm.getCurrentLevelNumber()).toBe(1);
  });

  it('returns total level count', () => {
    const lm = createLevelManager({ levels: TEST_LEVELS });
    expect(lm.getLevelCount()).toBe(3);
  });

  it('returns current level definition', () => {
    const lm = createLevelManager({ levels: TEST_LEVELS });
    const level = lm.getCurrentLevel();
    expect(level.name).toBe('Test Level 1');
    expect(level.bumpers.length).toBe(2);
    expect(level.targetScore).toBe(3000);
  });

  it('returns target score for current level', () => {
    const lm = createLevelManager({ levels: TEST_LEVELS });
    expect(lm.getTargetScore()).toBe(3000);
  });

  it('can advance when score meets threshold', () => {
    const lm = createLevelManager({ levels: TEST_LEVELS });
    expect(lm.canAdvance(3000)).toBe(true);
    expect(lm.canAdvance(2999)).toBe(false);
  });

  it('cannot advance from last level', () => {
    const lm = createLevelManager({ levels: TEST_LEVELS });
    lm.setLevel(2); // Last level
    expect(lm.canAdvance(99999)).toBe(false);
  });

  it('advances to the next level', () => {
    const lm = createLevelManager({ levels: TEST_LEVELS });
    expect(lm.advance()).toBe(true);
    expect(lm.getCurrentLevelNumber()).toBe(2);
    expect(lm.getTargetScore()).toBe(8000);
  });

  it('cannot advance past last level', () => {
    const lm = createLevelManager({ levels: TEST_LEVELS });
    lm.advance();
    lm.advance();
    expect(lm.advance()).toBe(false);
    expect(lm.getCurrentLevelNumber()).toBe(3);
  });

  it('builds entities for current level', () => {
    const lm = createLevelManager({ levels: TEST_LEVELS });
    const entities = lm.buildEntities();
    expect(entities.bumpers.length).toBe(2);
    expect(entities.slingshots.length).toBe(1);
    expect(entities.walls.length).toBe(1);
    // Check that entities are created with correct type
    expect(entities.bumpers[0].type).toBe('bumper');
    expect(entities.slingshots[0].type).toBe('slingshot');
    expect(entities.walls[0].type).toBe('wall');
  });

  it('sets level directly', () => {
    const lm = createLevelManager({ levels: TEST_LEVELS });
    lm.setLevel(2);
    expect(lm.getCurrentLevelNumber()).toBe(3);
    expect(lm.getCurrentLevel().name).toBe('Test Level 3');
  });

  it('ignores invalid level index', () => {
    const lm = createLevelManager({ levels: TEST_LEVELS });
    lm.setLevel(10);
    expect(lm.getCurrentLevelNumber()).toBe(1);
    lm.setLevel(-1);
    expect(lm.getCurrentLevelNumber()).toBe(1);
  });

  it('resets to first level', () => {
    const lm = createLevelManager({ levels: TEST_LEVELS });
    lm.advance();
    lm.reset();
    expect(lm.getCurrentLevelIndex()).toBe(0);
    expect(lm.getCurrentLevelNumber()).toBe(1);
  });

  it('returns a snapshot', () => {
    const lm = createLevelManager({ levels: TEST_LEVELS });
    const snap = lm.getSnapshot();
    expect(snap.currentLevel).toBe(1);
    expect(snap.totalLevels).toBe(3);
    expect(snap.levelName).toBe('Test Level 1');
    expect(snap.targetScore).toBe(3000);
  });
});

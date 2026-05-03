/**
 * @fileoverview Level data and parsing for Sokoban.
 * Provides level definitions in standard Sokoban text format and a pure
 * parseLevel() function that converts raw map data into a structured game state.
 */

import { CELL } from '../config.js';

/**
 * Classic Sokoban levels encoded as arrays of strings.
 * Legend:
 *   '#' = Wall
 *   ' ' = Floor
 *   '.' = Target
 *   '$' = Box
 *   '@' = Player
 *   '+' = Player on target
 *   '*' = Box on target
 */
export const LEVELS = [
  {
    id: 1,
    name: 'First Steps',
    map: [
      '  ###  ',
      '  #.#  ',
      '  # ###',
      '###$ $.#',
      '#. $@###',
      '####  ',
      '      ',
    ],
  },
  {
    id: 2,
    name: 'Two Boxes',
    map: [
      '######',
      '#    #',
      '# ## #',
      '# @$.#',
      '#  $.#',
      '#  ###',
      '#####  ',
    ],
  },
  {
    id: 3,
    name: 'Corner Work',
    map: [
      '####  ',
      '#  ###',
      '# $$ #',
      '#.  .#',
      '# @  #',
      '######',
    ],
  },
  {
    id: 4,
    name: 'Think Ahead',
    map: [
      ' #####',
      ' #   #',
      '## #.#',
      '# $  #',
      '# $  #',
      '#  .@#',
      '######',
    ],
  },
  {
    id: 5,
    name: 'L-Shape',
    map: [
      ' ######',
      '## .  #',
      '# $ $ #',
      '#. $ .#',
      '#  @  #',
      '##  ###',
      ' #####',
    ],
  },
  {
    id: 6,
    name: 'Warehouse',
    map: [
      '  ######',
      '  #    #',
      '  # ## #',
      '### $  #',
      '#  $ ###',
      '#.## @# ',
      '#. . $ # ',
      '#   ####',
      '#####   ',
    ],
  },
  {
    id: 7,
    name: 'Classic 1',
    map: [
      '    #####',
      '    #   #',
      '    #$  #',
      '  ###  $##',
      '  #  $ $ #',
      '### # ## #   ######',
      '#   # ## #####  ..#',
      '# $  $          ..#',
      '##### ### #@##  ..#',
      '    #     #########',
      '    #######',
    ],
  },
];

/**
 * Parse a level's raw map data into a structured game state.
 * Pure function -- no side effects.
 *
 * @param {object} levelData - Level object with `id`, `name`, `map` fields.
 * @returns {{ walls: Set<string>, floors: Set<string>, targets: Set<string>,
 *             boxPositions: {x:number,y:number}[], playerPos: {x:number,y:number},
 *             width: number, height: number }}
 */
export function parseLevel(levelData) {
  const walls = new Set();
  const floors = new Set();
  const targets = new Set();
  const boxPositions = [];
  let playerPos = null;

  const map = levelData.map;
  const height = map.length;
  let width = 0;

  for (let y = 0; y < map.length; y++) {
    const row = map[y];
    if (row.length > width) {
      width = row.length;
    }
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const key = `${x},${y}`;
      switch (ch) {
        case CELL.WALL:
          walls.add(key);
          break;
        case CELL.FLOOR:
          floors.add(key);
          break;
        case CELL.TARGET:
          targets.add(key);
          floors.add(key);
          break;
        case CELL.BOX:
          boxPositions.push({ x, y });
          floors.add(key);
          break;
        case CELL.PLAYER:
          playerPos = { x, y };
          floors.add(key);
          break;
        case CELL.PLAYER_ON_TARGET:
          playerPos = { x, y };
          targets.add(key);
          floors.add(key);
          break;
        case CELL.BOX_ON_TARGET:
          boxPositions.push({ x, y });
          targets.add(key);
          floors.add(key);
          break;
        default:
          // Empty space outside playable area -- ignore
          break;
      }
    }
  }

  return {
    id: levelData.id,
    name: levelData.name,
    walls,
    floors,
    targets,
    boxPositions,
    playerPos,
    width,
    height,
  };
}

/**
 * Check whether a parsed level is valid (has exactly one player, at least one box and target).
 *
 * @param {object} parsed - Result from parseLevel.
 * @returns {boolean}
 */
export function isValidLevel(parsed) {
  return (
    parsed.playerPos !== null &&
    parsed.boxPositions.length > 0 &&
    parsed.targets.size > 0 &&
    parsed.boxPositions.length === parsed.targets.size
  );
}

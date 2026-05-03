/**
 * @fileoverview Maze data and parser for Pac-Man.
 * Defines classic maze layouts as character matrices and provides
 * a pure-function parser that converts them into structured game data.
 * No DOM dependencies.
 */

import { CELL } from '../config.js';

/**
 * Classic Pac-Man maze - Level 1.
 * Legend: '#' = wall, '.' = dot, 'o' = power pellet, ' ' = empty,
 *         '-' = ghost door, 'P' = player start, 'G' = ghost start.
 * 28 columns x 31 rows.
 */
const MAZE_LEVEL_1 = [
  '############################',
  '#............##............#',
  '#.####.#####.##.#####.####.#',
  '#o####.#####.##.#####.####o#',
  '#..........................#',
  '#.####.##.########.##.####.#',
  '#......##....##....##......#',
  '######.#####.##.#####.######',
  '     #.#####.##.#####.#     ',
  '     #.##          ##.#     ',
  '     #.## ###--### ##.#     ',
  '######.## #      # ##.######',
  '      .   # GGGG #   .      ',
  '######.## #      # ##.######',
  '     #.## ######## ##.#     ',
  '     #.##          ##.#     ',
  '     #.## ######## ##.#     ',
  '######.## ######## ##.######',
  '#............##............#',
  '#.####.#####.##.#####.####.#',
  '#o..##.......P.......##..o#',
  '###.##.##.########.##.##.###',
  '#......##....##....##......#',
  '#.##########.##.##########.#',
  '#..........................#',
  '############################',
];

/**
 * Level 2 maze - alternative layout with different wall configuration.
 * Features a more open center and additional side corridors.
 * 28 columns x 31 rows.
 */
const MAZE_LEVEL_2 = [
  '############################',
  '#............##............#',
  '#o####.......##.......####o#',
  '#.####.#####.##.#####.####.#',
  '#..........................#',
  '#.####.##.########.##.####.#',
  '#......##....##....##......#',
  '######.#####.##.#####.######',
  '     #.#####.##.#####.#     ',
  '     #.##    .    ##.#      ',
  '     #.## ###--### ##.#     ',
  '######.## #      # ##.######',
  '      .   # GGGG #   .      ',
  '######.## #      # ##.######',
  '     #.## ######## ##.#     ',
  '     #.##    .    ##.#      ',
  '     #.## ######## ##.#     ',
  '######.##.########.##.######',
  '#............##............#',
  '#.####.#####.##.#####.####.#',
  '#o..##.......P.......##..o#',
  '###.##.##.########.##.##.###',
  '#......##..........##......#',
  '#.##########.##.##########.#',
  '#..........................#',
  '############################',
];

/**
 * All level maps indexed by level number (1-based).
 * Levels beyond the defined set wrap around.
 */
export const LEVEL_MAPS = [MAZE_LEVEL_1, MAZE_LEVEL_2];

/**
 * Parse a maze character matrix into structured game data.
 * Pure function - no side effects.
 *
 * @param {string[]} mazeData - Array of strings, each representing a row.
 * @returns {{ width: number, height: number, walls: Set<string>, dots: Set<string>,
 *             powerPellets: Set<string>, playerStart: {x:number,y:number},
 *             ghostStarts: {x:number,y:number}[], ghostDoorPositions: {x:number,y:number}[],
 *             ghostHouse: {xMin:number, xMax:number, yMin:number, yMax:number} }}
 */
export function parseMaze(mazeData) {
  const height = mazeData.length;
  const width = mazeData[0].length;

  const walls = new Set();
  const dots = new Set();
  const powerPellets = new Set();
  const ghostStarts = [];
  const ghostDoorPositions = [];
  let playerStart = { x: 0, y: 0 };

  let ghostXMin = Infinity;
  let ghostXMax = -Infinity;
  let ghostYMin = Infinity;
  let ghostYMax = -Infinity;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < mazeData[y].length; x++) {
      const ch = mazeData[y][x];
      const key = `${x},${y}`;

      switch (ch) {
        case CELL.WALL:
          walls.add(key);
          break;
        case CELL.DOT:
          dots.add(key);
          break;
        case CELL.POWER_PELLET:
          powerPellets.add(key);
          break;
        case CELL.PLAYER_START:
          playerStart = { x, y };
          break;
        case CELL.GHOST_START:
          ghostStarts.push({ x, y });
          ghostXMin = Math.min(ghostXMin, x);
          ghostXMax = Math.max(ghostXMax, x);
          ghostYMin = Math.min(ghostYMin, y);
          ghostYMax = Math.max(ghostYMax, y);
          break;
        case CELL.GHOST_DOOR:
          ghostDoorPositions.push({ x, y });
          break;
        default:
          break;
      }
    }
  }

  const ghostHouse = {
    xMin: ghostXMin !== Infinity ? ghostXMin : 0,
    xMax: ghostXMax !== -Infinity ? ghostXMax : 0,
    yMin: ghostYMin !== Infinity ? ghostYMin : 0,
    yMax: ghostYMax !== -Infinity ? ghostYMax : 0,
  };

  return {
    width,
    height,
    walls,
    dots,
    powerPellets,
    playerStart,
    ghostStarts,
    ghostDoorPositions,
    ghostHouse,
  };
}

/**
 * Check if a position is a wall.
 * Pure function.
 *
 * @param {Set<string>} walls - Set of "x,y" wall position keys.
 * @param {number} x - Column index.
 * @param {number} y - Row index.
 * @returns {boolean}
 */
export function isWall(walls, x, y) {
  return walls.has(`${x},${y}`);
}

/**
 * Check if a position has a dot.
 *
 * @param {Set<string>} dots - Set of "x,y" dot position keys.
 * @param {number} x
 * @param {number} y
 * @returns {boolean}
 */
export function isDot(dots, x, y) {
  return dots.has(`${x},${y}`);
}

/**
 * Check if a position has a power pellet.
 *
 * @param {Set<string>} powerPellets - Set of "x,y" power pellet keys.
 * @param {number} x
 * @param {number} y
 * @returns {boolean}
 */
export function isPowerPellet(powerPellets, x, y) {
  return powerPellets.has(`${x},${y}`);
}

/**
 * Get the level map for a given level number (1-based).
 * Wraps around using modulo if level exceeds available maps.
 *
 * @param {number} levelNum - 1-based level number.
 * @returns {string[]} Maze character matrix.
 */
export function getLevelMap(levelNum) {
  const index = (levelNum - 1) % LEVEL_MAPS.length;
  return LEVEL_MAPS[index];
}

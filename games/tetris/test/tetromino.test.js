/**
 * @fileoverview Unit tests for tetromino definitions and rotation functions.
 */

import { describe, it, expect } from 'vitest';
import {
  TETROMINO_TYPES,
  getMatrix,
  rotateMatrixCW,
  rotateMatrixCCW,
  getWallKickOffsets,
  createPiece,
  getPieceCells,
} from '../src/core/tetromino.js';

describe('TETROMINO_TYPES', () => {
  it('should contain all 7 standard tetromino types', () => {
    expect(TETROMINO_TYPES).toEqual(['I', 'O', 'T', 'S', 'Z', 'J', 'L']);
  });

  it('should have exactly 7 types', () => {
    expect(TETROMINO_TYPES).toHaveLength(7);
  });
});

describe('getMatrix', () => {
  it('should return a matrix for each type at rotation 0', () => {
    for (const type of TETROMINO_TYPES) {
      const matrix = getMatrix(type, 0);
      expect(matrix).toBeInstanceOf(Array);
      expect(matrix.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('should return different matrices for different rotations', () => {
    const m0 = getMatrix('T', 0);
    const m1 = getMatrix('T', 1);
    expect(m0).not.toEqual(m1);
  });

  it('should throw for unknown types', () => {
    expect(() => getMatrix('X', 0)).toThrow('Unknown tetromino type');
  });

  it('should handle negative rotation by wrapping', () => {
    const m = getMatrix('T', -1);
    const m3 = getMatrix('T', 3);
    expect(m).toEqual(m3);
  });

  it('should handle rotation > 3 by wrapping', () => {
    const m = getMatrix('T', 4);
    const m0 = getMatrix('T', 0);
    expect(m).toEqual(m0);
  });

  it('should return independent copies (not references)', () => {
    const m1 = getMatrix('T', 0);
    const m2 = getMatrix('T', 0);
    m1[0][0] = 99;
    expect(m2[0][0]).not.toBe(99);
  });

  it('I piece has 4x4 matrices', () => {
    const m = getMatrix('I', 0);
    expect(m.length).toBe(4);
    expect(m[0].length).toBe(4);
  });

  it('O piece has 2x2 matrices', () => {
    const m = getMatrix('O', 0);
    expect(m.length).toBe(2);
    expect(m[0].length).toBe(2);
  });

  it('T, S, Z, J, L pieces have 3x3 matrices', () => {
    for (const type of ['T', 'S', 'Z', 'J', 'L']) {
      const m = getMatrix(type, 0);
      expect(m.length).toBe(3);
      expect(m[0].length).toBe(3);
    }
  });

  it('each tetromino matrix should have exactly 4 filled cells', () => {
    for (const type of TETROMINO_TYPES) {
      for (let r = 0; r < 4; r++) {
        const m = getMatrix(type, r);
        let count = 0;
        for (const row of m) {
          for (const cell of row) {
            if (cell) count++;
          }
        }
        expect(count).toBe(4);
      }
    }
  });
});

describe('rotateMatrixCW', () => {
  it('should rotate a 3x3 matrix clockwise', () => {
    const input = [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ];
    const expected = [
      [7, 4, 1],
      [8, 5, 2],
      [9, 6, 3],
    ];
    expect(rotateMatrixCW(input)).toEqual(expected);
  });

  it('should rotate a 2x2 matrix clockwise', () => {
    const input = [
      [1, 2],
      [3, 4],
    ];
    const expected = [
      [3, 1],
      [4, 2],
    ];
    expect(rotateMatrixCW(input)).toEqual(expected);
  });

  it('should return a new matrix (pure function)', () => {
    const input = [[1, 0], [0, 0]];
    const result = rotateMatrixCW(input);
    expect(result).not.toBe(input);
  });

  it('4 CW rotations should return to original', () => {
    const original = getMatrix('T', 0);
    let current = original;
    for (let i = 0; i < 4; i++) {
      current = rotateMatrixCW(current);
    }
    expect(current).toEqual(original);
  });
});

describe('rotateMatrixCCW', () => {
  it('should rotate a 3x3 matrix counter-clockwise', () => {
    const input = [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ];
    const expected = [
      [3, 6, 9],
      [2, 5, 8],
      [1, 4, 7],
    ];
    expect(rotateMatrixCCW(input)).toEqual(expected);
  });

  it('should be the inverse of CW rotation', () => {
    const m = getMatrix('T', 0);
    expect(rotateMatrixCCW(rotateMatrixCW(m))).toEqual(m);
  });
});

describe('getWallKickOffsets', () => {
  it('should return offsets for J piece rotation 0>1', () => {
    const offsets = getWallKickOffsets('J', 0, 1);
    expect(offsets.length).toBe(5);
    expect(offsets[0]).toEqual([0, 0]);
  });

  it('should return offsets for I piece rotation 0>1', () => {
    const offsets = getWallKickOffsets('I', 0, 1);
    expect(offsets.length).toBe(5);
    expect(offsets[0]).toEqual([0, 0]);
  });

  it('O piece should only have zero offset', () => {
    const offsets = getWallKickOffsets('O', 0, 1);
    expect(offsets).toEqual([[0, 0]]);
  });
});

describe('createPiece', () => {
  it('should create a piece with default position and rotation', () => {
    const piece = createPiece('T');
    expect(piece.type).toBe('T');
    expect(piece.x).toBe(0);
    expect(piece.y).toBe(0);
    expect(piece.rotation).toBe(0);
    expect(piece.matrix).toBeInstanceOf(Array);
    expect(piece.color).toBe('#a000f0');
  });

  it('should create a piece at given position', () => {
    const piece = createPiece('I', 3, 0);
    expect(piece.x).toBe(3);
    expect(piece.y).toBe(0);
  });

  it('should create a piece with given rotation', () => {
    const piece = createPiece('T', 0, 0, 1);
    expect(piece.rotation).toBe(1);
  });
});

describe('getPieceCells', () => {
  it('should return absolute positions of filled cells', () => {
    const piece = createPiece('O', 4, 10);
    const cells = getPieceCells(piece);
    expect(cells).toHaveLength(4);
    // O piece is 2x2, all filled
    expect(cells).toContainEqual({ x: 4, y: 10 });
    expect(cells).toContainEqual({ x: 5, y: 10 });
    expect(cells).toContainEqual({ x: 4, y: 11 });
    expect(cells).toContainEqual({ x: 5, y: 11 });
  });

  it('T piece at origin should have correct cells', () => {
    const piece = createPiece('T', 0, 0, 0);
    const cells = getPieceCells(piece);
    // T at rotation 0:
    // [0,1,0]
    // [1,1,1]
    // [0,0,0]
    expect(cells).toHaveLength(4);
    expect(cells).toContainEqual({ x: 1, y: 0 });
    expect(cells).toContainEqual({ x: 0, y: 1 });
    expect(cells).toContainEqual({ x: 1, y: 1 });
    expect(cells).toContainEqual({ x: 2, y: 1 });
  });

  it('should handle I piece at rotation 1', () => {
    const piece = createPiece('I', 3, 5, 1);
    const cells = getPieceCells(piece);
    // I at rotation 1:
    // [0,0,1,0]
    // [0,0,1,0]
    // [0,0,1,0]
    // [0,0,1,0]
    expect(cells).toHaveLength(4);
    expect(cells).toContainEqual({ x: 5, y: 5 });
    expect(cells).toContainEqual({ x: 5, y: 6 });
    expect(cells).toContainEqual({ x: 5, y: 7 });
    expect(cells).toContainEqual({ x: 5, y: 8 });
  });
});

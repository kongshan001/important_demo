/**
 * @fileoverview Unit tests for playfield and collision detection.
 */

import { describe, it, expect } from 'vitest';
import {
  createPlayfield,
  isValidPosition,
  lockPiece,
  getGhostY,
  isPieceInHiddenRows,
  hasBlocksInHiddenRows,
} from '../src/core/playfield.js';
import { createPiece, getMatrix } from '../src/core/tetromino.js';
import { TOTAL_ROWS, COLS } from '../src/config.js';

describe('createPlayfield', () => {
  it('should create a playfield with correct dimensions', () => {
    const pf = createPlayfield();
    expect(pf.length).toBe(TOTAL_ROWS);
    for (const row of pf) {
      expect(row.length).toBe(COLS);
    }
  });

  it('should create an empty playfield', () => {
    const pf = createPlayfield();
    for (const row of pf) {
      for (const cell of row) {
        expect(cell).toBeNull();
      }
    }
  });
});

describe('isValidPosition', () => {
  it('should allow a piece in the center of empty playfield', () => {
    const pf = createPlayfield();
    const piece = createPiece('T', 4, 10);
    expect(isValidPosition(pf, piece)).toBe(true);
  });

  it('should reject piece going past left wall', () => {
    const pf = createPlayfield();
    const piece = createPiece('T', -1, 10);
    expect(isValidPosition(pf, piece)).toBe(false);
  });

  it('should reject piece going past right wall', () => {
    const pf = createPlayfield();
    const piece = createPiece('T', COLS - 1, 10);
    expect(isValidPosition(pf, piece)).toBe(false);
  });

  it('should reject piece going past bottom', () => {
    const pf = createPlayfield();
    const piece = createPiece('T', 4, TOTAL_ROWS - 1);
    expect(isValidPosition(pf, piece)).toBe(false);
  });

  it('should allow piece at top (hidden rows)', () => {
    const pf = createPlayfield();
    const piece = createPiece('T', 4, 0);
    expect(isValidPosition(pf, piece)).toBe(true);
  });

  it('should detect collision with locked blocks', () => {
    const pf = createPlayfield();
    pf[10][4] = 'T';
    const piece = createPiece('T', 4, 9);
    // T at rotation 0 has cells at (1,0), (0,1), (1,1), (2,1) relative
    // At (4,9): cells at (5,9), (4,10), (5,10), (6,10)
    // pf[10][4] is 'T', so collision at (4,10)
    expect(isValidPosition(pf, piece)).toBe(false);
  });

  it('should allow piece above locked blocks', () => {
    const pf = createPlayfield();
    pf[12][4] = 'T';
    const piece = createPiece('T', 4, 5);
    expect(isValidPosition(pf, piece)).toBe(true);
  });

  it('should allow negative Y positions (above playfield) as valid', () => {
    const pf = createPlayfield();
    const piece = createPiece('T', 4, -1);
    // T at rotation 0 row 2 is all zeros, so only rows 0-1 matter
    // row 0 (y=-1+0=-1) skipped, row 1 (y=-1+1=0) checked
    expect(isValidPosition(pf, piece)).toBe(true);
  });
});

describe('lockPiece', () => {
  it('should lock a piece onto the playfield', () => {
    const pf = createPlayfield();
    const piece = createPiece('T', 4, 10);
    const newPf = lockPiece(pf, piece);
    // T at rotation 0: (5,10), (4,11), (5,11), (6,11)
    expect(newPf[10][5]).toBe('T');
    expect(newPf[11][4]).toBe('T');
    expect(newPf[11][5]).toBe('T');
    expect(newPf[11][6]).toBe('T');
  });

  it('should not modify the original playfield', () => {
    const pf = createPlayfield();
    const piece = createPiece('T', 4, 10);
    lockPiece(pf, piece);
    // Original should be untouched
    expect(pf[10][5]).toBeNull();
  });

  it('should handle O piece locking', () => {
    const pf = createPlayfield();
    const piece = createPiece('O', 3, 15);
    const newPf = lockPiece(pf, piece);
    expect(newPf[15][3]).toBe('O');
    expect(newPf[15][4]).toBe('O');
    expect(newPf[16][3]).toBe('O');
    expect(newPf[16][4]).toBe('O');
  });

  it('should lock I piece at rotation 1', () => {
    const pf = createPlayfield();
    const piece = createPiece('I', 3, 5, 1);
    const newPf = lockPiece(pf, piece);
    // I at rotation 1: column 2 of 4x4 matrix, at x=3 -> boardX=5
    expect(newPf[5][5]).toBe('I');
    expect(newPf[6][5]).toBe('I');
    expect(newPf[7][5]).toBe('I');
    expect(newPf[8][5]).toBe('I');
  });
});

describe('getGhostY', () => {
  it('should return current Y if piece is already at bottom', () => {
    const pf = createPlayfield();
    // Place a piece at the very bottom
    const piece = createPiece('O', 4, TOTAL_ROWS - 2);
    expect(getGhostY(pf, piece)).toBe(TOTAL_ROWS - 2);
  });

  it('should return landing position for piece at top', () => {
    const pf = createPlayfield();
    const piece = createPiece('O', 4, 0);
    // O piece is 2x2, so lands at TOTAL_ROWS - 2
    expect(getGhostY(pf, piece)).toBe(TOTAL_ROWS - 2);
  });

  it('should stop above locked blocks', () => {
    const pf = createPlayfield();
    // Lock a row of blocks at row 15
    for (let col = 0; col < COLS; col++) {
      pf[15][col] = 'T';
    }
    const piece = createPiece('O', 4, 0);
    // O piece is 2 tall, so it should land at y=13 (rows 13-14)
    expect(getGhostY(pf, piece)).toBe(13);
  });

  it('should work for I piece', () => {
    const pf = createPlayfield();
    const piece = createPiece('I', 3, 0, 0);
    // I at rotation 0: row 1 has the 4 cells, so lands at TOTAL_ROWS - 2
    expect(getGhostY(pf, piece)).toBe(TOTAL_ROWS - 2);
  });
});

describe('isPieceInHiddenRows', () => {
  it('should detect piece in hidden rows', () => {
    const piece = createPiece('T', 4, 0);
    expect(isPieceInHiddenRows(piece)).toBe(true);
  });

  it('should not detect piece below hidden rows', () => {
    const piece = createPiece('T', 4, 2);
    expect(isPieceInHiddenRows(piece)).toBe(false);
  });

  it('should detect piece partially in hidden rows', () => {
    // T piece at y=1: row 0 cells are at y=1 (hidden), row 1 cells at y=2
    const piece = createPiece('T', 4, 1);
    expect(isPieceInHiddenRows(piece)).toBe(true);
  });
});

describe('hasBlocksInHiddenRows', () => {
  it('should return false for empty playfield', () => {
    const pf = createPlayfield();
    expect(hasBlocksInHiddenRows(pf)).toBe(false);
  });

  it('should return true when blocks are in hidden rows', () => {
    const pf = createPlayfield();
    pf[1][5] = 'T';
    expect(hasBlocksInHiddenRows(pf)).toBe(true);
  });

  it('should return false when blocks are only in visible rows', () => {
    const pf = createPlayfield();
    pf[5][5] = 'T';
    expect(hasBlocksInHiddenRows(pf)).toBe(false);
  });
});

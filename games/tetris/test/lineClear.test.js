/**
 * @fileoverview Unit tests for line clearing logic.
 */

import { describe, it, expect } from 'vitest';
import {
  isRowFull,
  getFullRows,
  clearLines,
} from '../src/core/lineClear.js';
import { createPlayfield, lockPiece } from '../src/core/playfield.js';
import { createPiece } from '../src/core/tetromino.js';
import { COLS, TOTAL_ROWS, HIDDEN_ROWS } from '../src/config.js';

describe('isRowFull', () => {
  it('should return true for a fully occupied row', () => {
    const row = new Array(COLS).fill('T');
    expect(isRowFull(row)).toBe(true);
  });

  it('should return false for an empty row', () => {
    const row = new Array(COLS).fill(null);
    expect(isRowFull(row)).toBe(false);
  });

  it('should return false for a partially filled row', () => {
    const row = new Array(COLS).fill('T');
    row[5] = null;
    expect(isRowFull(row)).toBe(false);
  });
});

describe('getFullRows', () => {
  it('should return empty array for an empty playfield', () => {
    const pf = createPlayfield();
    expect(getFullRows(pf)).toEqual([]);
  });

  it('should detect a single full row', () => {
    const pf = createPlayfield();
    const rowIdx = TOTAL_ROWS - 1;
    for (let col = 0; col < COLS; col++) {
      pf[rowIdx][col] = 'T';
    }
    expect(getFullRows(pf)).toEqual([rowIdx]);
  });

  it('should detect multiple full rows', () => {
    const pf = createPlayfield();
    for (let col = 0; col < COLS; col++) {
      pf[TOTAL_ROWS - 1][col] = 'T';
      pf[TOTAL_ROWS - 2][col] = 'I';
    }
    expect(getFullRows(pf)).toEqual([TOTAL_ROWS - 2, TOTAL_ROWS - 1]);
  });

  it('should not count hidden rows as full rows', () => {
    const pf = createPlayfield();
    for (let col = 0; col < COLS; col++) {
      pf[0][col] = 'T'; // hidden row
    }
    expect(getFullRows(pf)).toEqual([]);
  });
});

describe('clearLines', () => {
  it('should return same playfield when no lines to clear', () => {
    const pf = createPlayfield();
    const result = clearLines(pf);
    expect(result.linesCleared).toBe(0);
    expect(result.clearedRows).toEqual([]);
  });

  it('should clear a single full row', () => {
    const pf = createPlayfield();
    // Fill bottom row
    const fullRow = TOTAL_ROWS - 1;
    for (let col = 0; col < COLS; col++) {
      pf[fullRow][col] = 'T';
    }
    // Also put some blocks in the row above
    pf[fullRow - 1][0] = 'I';

    const result = clearLines(pf);
    expect(result.linesCleared).toBe(1);
    expect(result.clearedRows).toEqual([fullRow]);

    // The blocks from row above should have shifted down
    expect(result.newPlayfield[fullRow][0]).toBe('I');
    expect(result.newPlayfield[fullRow - 1][0]).toBeNull();
  });

  it('should clear 4 rows at once (Tetris)', () => {
    const pf = createPlayfield();
    // Fill bottom 4 rows
    for (let row = TOTAL_ROWS - 4; row < TOTAL_ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        pf[row][col] = 'T';
      }
    }
    const result = clearLines(pf);
    expect(result.linesCleared).toBe(4);
    expect(result.clearedRows).toHaveLength(4);

    // Top 4 rows should now be empty
    for (let row = 0; row < HIDDEN_ROWS + 4; row++) {
      for (let col = 0; col < COLS; col++) {
        expect(result.newPlayfield[row][col]).toBeNull();
      }
    }
  });

  it('should correctly shift non-contiguous cleared rows', () => {
    const pf = createPlayfield();
    // Fill rows 19 and 17 (skip 18)
    for (let col = 0; col < COLS; col++) {
      pf[19][col] = 'T';
      pf[17][col] = 'T';
    }
    // Row 18 has a single block
    pf[18][0] = 'I';

    const result = clearLines(pf);
    expect(result.linesCleared).toBe(2);

    // Row 18's block should have shifted down
    // After clearing rows 17 and 19:
    // Row 19 (was 19, cleared), row 17 (was 17, cleared)
    // Rows shift: empty rows added at top, other rows fall
    // Original: row 0-16, 17(full), 18(has I), 19(full)
    // After: 2 empty rows at top, then rows 0-16, then row 18 (has I at [0])
    // Row 18 ends up at index 19 (2 empty + 17 rows from 0-16 + 1 row from 18)
    expect(result.newPlayfield[19][0]).toBe('I');
  });

  it('should not modify the original playfield', () => {
    const pf = createPlayfield();
    for (let col = 0; col < COLS; col++) {
      pf[TOTAL_ROWS - 1][col] = 'T';
    }
    clearLines(pf);
    // Original should still have full row
    expect(pf[TOTAL_ROWS - 1][0]).toBe('T');
  });
});

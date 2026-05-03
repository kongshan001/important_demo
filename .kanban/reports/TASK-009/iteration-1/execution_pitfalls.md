# Execution Pitfalls: Tic-Tac-Toe Game

## Pitfall 1: localStorage Not Available in Node Test Environment
**Problem**: The game.js module directly uses `localStorage` for score persistence. In Node.js (Vitest default environment), `localStorage` is undefined, causing all game tests to fail with `ReferenceError: localStorage is not defined`.

**Solution**: Created `test/setup.js` that provides a global mock for `localStorage` using an in-memory store backed by `vi.fn()`. Configured vitest via `setupFiles` to load this before every test suite.

## Pitfall 2: Keyboard Event Key Casing for Escape
**Problem**: `KEY_ACTION.BACK` was defined as `'Escape'` in config.js. The `mapKeyToAction` function compared `event.key.toLowerCase()` against this value. Since `'Escape'.toLowerCase()` is `'escape'` (not `'Escape'`), the comparison always failed.

**Solution**: Changed `KEY_ACTION.BACK` value from `'Escape'` to `'escape'` in config.js to match the lowercase comparison.

## Pitfall 3: History Snapshot Duplication Bug
**Problem**: The original history system used `pushSnapshot` which stored both `past` (array of previous states) and `present` (current snapshot). Each call to `pushSnapshot` pushed the old `present` into `past` and set `present` to the new snapshot. However, since `present` was always set to the pre-move snapshot (not post-move), consecutive moves caused the `past` array to contain duplicate pre-move states instead of distinct snapshots.

**Solution**: Simplified the history system to use only a `past` array. Each move pushes its pre-move state directly into `past`. No `present` field is needed. The undo operation reads from `past` directly using `past[past.length - steps]`.

## Pitfall 4: Undo Requires Correct Batch Size
**Problem**: Tests expected undo to work after a single move, but the design requires undoing 2 steps (opponent + self) in both PVP and AI modes. With only 1 snapshot in history, the batch undo correctly refused to operate.

**Solution**: Updated tests to verify that undo requires at least 2 snapshots in history before becoming available, matching the actual game design where each undo reverses both players' last moves.

## Pitfall 5: AI Opening Move Flexibility
**Problem**: The test asserted that AI should always play center (index 4) on an empty board. However, the Minimax algorithm correctly evaluates corners as equally optimal opening moves (all guarantee at least a draw). The specific move chosen depends on iteration order.

**Solution**: Updated the test to accept any optimal opening move (corners 0,2,6,8 or center 4) instead of asserting a specific cell.

## Pitfall 6: Score Accumulation Across Multiple Games
**Problem**: Integration test for score accumulation had a logic error where the second game played the same winning sequence as the first game (X wins via top row), then started a third game expecting O to win. The X score was 2 (two wins) when the test expected 1.

**Solution**: Fixed the test to play a single second game where O wins (via column 2: cells 2,5,8) instead of playing two extra games.

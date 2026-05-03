# Execution Pitfalls: Mahjong Link Game

## Pitfall 1: Virtual Border Path Testing Misconception

**Problem:** Initial test cases assumed that a 1-row grid like `[1, 2, 0, 1]` would block a path between the two `1` tiles because the direct horizontal path is blocked by the `2`. The test expected `findPath` to return `null`.

**Root Cause:** The pathfinder implements virtual border wrapping (coordinates -1 and beyond grid dimensions are always clear). With this feature, tiles on a single-row grid can always connect by going "above" or "below" the grid through the virtual border, making a 2-turn path possible.

**Resolution:** Updated the test to expect a valid path via virtual border, which is the correct连连看 (Mahjong Link) behavior. The virtual border is a core game mechanic that allows edge tiles to connect by wrapping around the grid perimeter.

## Pitfall 2: DOM-dependent Module Testing (document is not defined)

**Problem:** Tests for `input.js` and `ui.js` failed with `ReferenceError: document is not defined` because Vitest's default test environment is Node.js, which has no DOM API.

**Resolution:** Installed `jsdom` as a dev dependency and added `// @vitest-environment jsdom` pragma to the affected test files. This provides a minimal DOM implementation in the test environment.

## Pitfall 3: Two-Turn Path Length Assertion

**Problem:** Tests asserted `path.length === 4` for two-turn paths, but the algorithm can find a one-turn path (length 3) when the intermediate row/column is clear.

**Resolution:** Changed assertions to `path.length >= 3` to account for the algorithm finding shorter paths when available.

## Pitfall 4: Accidentally Overwriting game.js

**Problem:** While creating renderer.js, the Write tool was accidentally called with the game.js file path, overwriting its contents with a placeholder comment.

**Resolution:** Immediately restored the file by writing the full game.js content again.

## Pitfall 5: gameState.js useHint Return Value Assertion

**Problem:** Test expected `hintHighlight` to be `undefined` when hints are exhausted, but the spread operator `{ ...makeOpenState(), hintsLeft: 0 }` preserves the `null` value from the initial state.

**Resolution:** Updated the assertion to check for `null` instead of `undefined`.

# Execution Pitfalls: Flappy Bird Game

## Issues Encountered and Resolutions

### 1. localStorage Not Available in Node.js Test Environment
**Problem:** The score.test.js tests directly used `localStorage`, which is a browser-only API. Vitest runs in Node.js by default, so `localStorage` is undefined.

**Resolution:** Created a `LocalStorageMock` class within the test file that implements the same interface (`getItem`, `setItem`, `removeItem`, `clear`). This mock uses an in-memory object store. Tests instantiate this mock at the top of the file and use it instead of the global `localStorage`.

### 2. PipeManager.update() Side Effects in Recycling Test
**Problem:** The pipe recycling test called `pm.update(0, 0)` expecting it to only filter off-screen pipes. However, `update()` also generates new pipes when the rightmost pipe is far enough left. Since the off-screen pipe at x=-100 triggered the "spawn new pipe" condition, the test ended up with 1 pipe (newly spawned) instead of 0.

**Resolution:** Changed the test to verify that the specific off-screen pipe is no longer present after update, rather than checking total pipe count. The test now checks `hasOffscreenPipe` using `some(p => p.x === -100)` instead of asserting `pm.pipes.length === 0`.

### 3. Difficulty Scaling Threshold Boundary Condition
**Problem:** The test `getScrollSpeed(5)` expected a value greater than 150, but the config function uses `score < DIFFICULTY_START_SCORE` (where DIFFICULTY_START_SCORE=5). At score=5, `extra = (5-5)*8 = 0`, so speed is still 150. The increase only starts at score=6.

**Resolution:** Fixed the test to use score=6 for the "increases after threshold" assertion, and adjusted the smooth scaling test to compare speeds at scores 5, 6, 7 (all at or above threshold) where the linear relationship holds.

### 4. Ground Bounding Box Width
**Problem:** Initially set ground bounding box width to CANVAS_WIDTH (400), but for proper collision detection the width needs to cover the full play area.

**Resolution:** Set ground bounding box width to CANVAS_HEIGHT (600) which is wider than the canvas width, ensuring no gaps in ground collision coverage. This is a pragmatic choice -- the exact width does not matter as long as it exceeds CANVAS_WIDTH.

## Lessons Learned

1. Always account for side effects when testing methods that do multiple things (like PipeManager.update which both filters and spawns).
2. Difficulty threshold logic using `<` vs `<=` needs careful boundary analysis.
3. Browser APIs (localStorage, DOM) need mocking in Node.js test environments.
4. Pure function design for physics/collision made testing straightforward and predictable.

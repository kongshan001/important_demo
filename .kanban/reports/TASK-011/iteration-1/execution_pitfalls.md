# Execution Pitfalls: Space Invaders Game (TASK-011)

## Issues Encountered and Resolutions

### 1. Formation Boundary Detection in Tests
**Problem:** The `moveFormation` test initially used an offsetX of 100, which caused the full 11-column formation (472px wide) to exceed the 480px canvas width when stepping right. The test expected the offset to increase by FORMATION_STEP_X, but the boundary check triggered instead.

**Resolution:** Changed the test to use offsetX=0, where the formation (472px) stays within the 480px canvas even after stepping. Verified with a calculation: 0 + 8 + 472 = 480 <= 480.

### 2. Game Over to Restart Transition
**Problem:** The state machine only allows GAME_OVER -> READY, but the game's `start()` function tried to transition directly from GAME_OVER to PLAYING, which was rejected by the state machine.

**Resolution:** Modified `start()` to call `stateMachine.reset()` (which sets state to READY) before calling `stateMachine.transition(GameState.PLAYING)`. This ensures the two-step transition (GAME_OVER -> READY -> PLAYING) works correctly.

### 3. gameState.js Syntax Error
**Problem:** An extra closing parenthesis in the alien bullets filter: `.filter((b) => b.y < CANVAS_HEIGHT));` -- had two closing parens instead of one.

**Resolution:** Removed the extra parenthesis to `.filter((b) => b.y < CANVAS_HEIGHT);`.

### 4. Coverage Dependency Version Mismatch
**Problem:** `@vitest/coverage-v8@latest` (v4.x) was incompatible with `vitest@^3.1.1`.

**Resolution:** Installed `@vitest/coverage-v8@^3.1.1` to match the vitest version.

## Lessons Learned
- When testing formation movement, always calculate whether the formation fits within canvas bounds at the given offset.
- State machine transitions must be carefully mapped -- multi-step transitions (GAME_OVER -> READY -> PLAYING) require explicit intermediate steps.
- Always verify syntax of arrow functions in chain calls (map/filter) -- extra parentheses are a common typo.

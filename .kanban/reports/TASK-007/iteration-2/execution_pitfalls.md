# Execution Pitfalls: Sokoban Game - Iteration 2

## Issues Encountered

### 1. game.test.js syntax error after editing
**Problem**: After adding the new `describe('level completion integration')` block, the file had an extra closing `});` at the end, causing a JS parse error that vitest reported as "invalid JS syntax".

**Root Cause**: The original file ended with `});` for the main `describe('createGame')` block. The edit appended a new `describe` block but also included a closing `});` that was meant to close the original block -- resulting in a double close.

**Resolution**: Carefully reviewed the file structure and removed the duplicate closing brace.

### 2. Integration test for two-box level had incorrect map layout
**Problem**: The test map `'######', '#@$$..', '######'` placed two boxes adjacent to each other at (2,1) and (3,1). Pushing right would push box at (2,1) into box at (3,1), which is blocked.

**Root Cause**: The map was designed without careful analysis of the push mechanics. Adjacent boxes cannot be pushed in the same direction.

**Resolution**: Redesigned the test to use a level with a single box and multiple push targets, which better tests the multi-step movement flow.

### 3. Flaky particle position test
**Problem**: The existing test `should update particle positions based on velocity` used `ps.update(1000)` (1 second), but particles have a lifetime of 750-1500ms. Some particles would expire before the assertion could read their position.

**Root Cause**: The particle lifetime has random variation (`0.5 + Math.random() * 0.5` multiplied by 1500ms), so a 1000ms update could kill particles with lifetime < 1000ms.

**Resolution**: Changed to `ps.update(100)` (100ms) which is well below the minimum lifetime (750ms), ensuring particles survive. Also added a null check guard for robustness.

### 4. @vitest/coverage-v8 version mismatch
**Problem**: `npm install @vitest/coverage-v8` tried to install the latest version (4.x) which requires vitest 4.x, but the project uses vitest 1.6.x.

**Resolution**: Installed with explicit version constraint `@vitest/coverage-v8@^1.6.0` to match the existing vitest version.

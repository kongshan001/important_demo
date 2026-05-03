# Execution Decisions: Mahjong Link Game

## Decision 1: Virtual Border Extent

**Choice:** The virtual border extends one cell beyond each edge of the grid (row -1, col -1, row = gridRows, col = gridCols).

**Rationale:** This is the standard Mahjong Link convention. Paths can wrap around the grid edges by passing through the virtual border area. The pathfinder's `checkTwoCorner` function scans intermediate rows/columns from -1 to grid dimension (inclusive), allowing paths that exit and re-enter the grid boundaries.

## Decision 2: Path Detection Order (0-turn, 1-turn, 2-turn)

**Choice:** The pathfinder tries paths in order: straight line (0 turns), then 1-turn, then 2-turn. It returns the first valid path found.

**Rationale:** This is both efficient (shorter paths are found first with less computation) and produces the visually simplest path for the connection animation. If a straight path exists, there is no reason to compute a longer route.

## Decision 3: Pure Function Architecture for Game Logic

**Choice:** All game logic modules (grid.js, pathfinder.js, gameState.js) are pure functions that take state and return new state objects. No mutation of input data.

**Rationale:**
- Enables straightforward unit testing without mocking or setup/teardown
- Makes state transitions predictable and debuggable
- Prevents bugs from unintended side effects
- The game controller (game.js) manages state by threading the return values through update cycles

## Decision 4: Pattern Rendering via Unicode Characters

**Choice:** Use Unicode symbols (star, diamond, club, spade, heart, etc.) rendered via Canvas `fillText` instead of emoji or external images.

**Rationale:**
- No external asset dependencies
- Consistent cross-platform rendering (symbols vs emoji which vary by OS)
- Simple to implement with Canvas text drawing
- Easy to extend with additional patterns by adding to the PATTERN_THEMES.emoji array in config.js

## Decision 5: Factory Function Pattern for Subsystems

**Choice:** All subsystems (game, renderer, input manager, UI, particle system, state machine) use factory functions rather than classes.

**Rationale:** Consistent with the existing project convention. Factory functions provide clean encapsulation via closures without `this` binding issues. Each factory returns a public API object, keeping internal state private.

## Decision 6: Animation Timing via Game Controller

**Choice:** The game controller (game.js) manages animation timing with a simple `animTimer` variable, rather than delegating to the renderer or a separate animation system.

**Rationale:** Keeps the rendering layer stateless (it just draws whatever the current snapshot contains). The game controller knows when animations should start and end, and controls when to clear animation state. This separation keeps the renderer simple and testable.

## Decision 7: Grid Data Representation

**Choice:** Grid is a 2D array where 0 = empty and positive integers = pattern types (1-based).

**Rationale:** Matches the convention specified in the requirements (TC-008). The 1-based pattern IDs map directly to indices in the PATTERN_THEMES arrays via `(type - 1) % patterns.length`.

## Decision 8: jsdom for DOM Tests

**Choice:** Use `@vitest-environment jsdom` inline pragma only for input.test.js and ui.test.js, keeping the default environment as Node.

**Rationale:** Only two test files need DOM APIs. Using inline pragmas avoids the overhead of loading jsdom for the other 8 test files, keeping test execution fast.

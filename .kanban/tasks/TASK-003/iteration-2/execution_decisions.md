# Execution Decisions: TASK-003 Iteration 2

## Decision 1: Read CSS variables dynamically on each render

**Context:** The CSS uses `--cell-size`, `--cell-gap`, and `--grid-padding` custom properties that change at responsive breakpoints (480px and 360px). The JS renderer needs to compute absolute pixel positions for tiles.

**Options considered:**
1. **Read CSS variables on each render call** (chosen)
2. Listen for window `resize` events and recalculate
3. Use `ResizeObserver` on the grid container
4. Duplicate the responsive breakpoints in JS

**Rationale:** Option 1 is the simplest and most reliable. It requires no event listeners, no debounce logic, and no synchronization between CSS and JS breakpoint values. The performance cost of calling `getComputedStyle` for 3 properties ~16 times per render is negligible. Option 2 would require matching CSS breakpoint values in JS, which is fragile. Option 3 is overkill for a static grid. Option 4 duplicates logic and creates maintenance burden.

## Decision 2: Return mergedIds as Set from performMove

**Context:** The renderer needs to know which tiles were merged to apply the `tile-merged` CSS animation class.

**Options considered:**
1. **Return `mergedIds: Set<number>` from `performMove`** (chosen)
2. Return `mergedPositions: Array<{row,col}>` from `performMove`
3. Detect merged tiles by comparing grid state before/after in main.js
4. Tag merged tiles with a `_merged` flag on the tile objects

**Rationale:** Option 1 is clean and gives the renderer exactly what it needs (tile IDs to match against). Option 2 would require the caller to do grid lookups. Option 3 was the original broken approach -- it detected new IDs but could not distinguish merged tiles from moved tiles. Option 4 would pollute the tile data model with rendering concerns. The Set lookup (`has()`) is O(1) which is efficient for the renderer's per-tile check.

## Decision 3: Use fallback defaults in getCSSVar

**Context:** The renderer module is tested in a Node.js environment where `document.documentElement` and `getComputedStyle` may not be available or may return empty values.

**Decision:** The `getCSSVar()` function accepts a default value parameter and returns it when the CSS variable is empty or cannot be parsed. The `getCellMetrics()` function passes the original hardcoded values (80/8/10) as defaults. This ensures backward compatibility and graceful degradation in non-browser environments.

## Decision 4: Remove handleResize entirely instead of implementing it

**Context:** The original `handleResize` function was empty with a comment saying "dpad visibility is handled by CSS media query". After the responsive fix, all tile positioning is also handled dynamically.

**Decision:** Removed the empty function and its event listener entirely. There is no remaining JS resize logic needed -- the renderer reads current CSS values on every render call, and dpad visibility is pure CSS. Adding a resize handler that forces re-render would add complexity with no benefit, since 2048 is turn-based and only re-renders on user input.

## Decision 5: Clean up dead code in processLine

**Context:** The `processLine` function in `grid.js` had two pieces of dead code:
- An unused `merged` boolean array (was written to but never read)
- A redundant `originalNonNul` length comparison that was immediately followed by a more thorough position-by-position comparison

**Decision:** Removed both. The `mergedPositions` array already tracks where merges happened (which is what `merged` was attempting). The position-by-position loop plus the `mergedPositions.length > 0` check are sufficient for the `moved` detection.

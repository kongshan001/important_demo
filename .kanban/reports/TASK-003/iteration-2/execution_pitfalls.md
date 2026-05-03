# Execution Pitfalls: TASK-003 Iteration 2

## Pitfall 1: Module-level constants vs dynamic reads

**Problem:** The original renderer used module-level constants (`CELL_SIZE`, `CELL_GAP`, `GRID_PADDING`) that were evaluated once at import time. This meant even if CSS variables changed at runtime (due to responsive breakpoints), the JS positions would be stale.

**Solution:** Changed to reading CSS custom properties on every render call via `getComputedStyle(document.documentElement).getPropertyValue(...)`. This is called inside `getCellMetrics()` which runs each time `createTileElement()` is invoked. While this adds a `getComputedStyle` call per tile per render, the performance impact is negligible for a 4x4 grid (max 16 tiles, ~16 calls). The CSS properties are read from the computed style cache, not recalculated from scratch.

## Pitfall 2: Module caching in vitest when mocking document

**Problem:** Initial attempts to test the renderer module failed because `document.createElement` was not defined. The test setup file (`tests/setup.js`) provides a minimal `document` mock that only has `addEventListener`/`removeEventListener` for keydown events -- it does not have `createElement`. Additionally, ES modules are cached by Vite/vitest, so `import()` with query strings like `?t=timestamp` did not reliably force re-imports.

**Solution:** Used `vi.resetModules()` in `beforeEach` to invalidate the module cache before each test. Combined with setting `globalThis.document` and `globalThis.getComputedStyle` before the import, this ensured each test gets a fresh renderer module instance with the correct mocks in place.

## Pitfall 3: dataset type coercion in mock vs real DOM

**Problem:** In real browser DOM, `element.dataset` is a `DOMStringMap` that converts all values to strings. When `el.dataset.id = tile.id` is called with a numeric `tile.id`, the stored value becomes a string. However, in the test mock, `dataset` is a plain object `{}`, so `dataset.id = 1` stores a number, not a string.

**Solution:** Used loose equality (`==`) in the test helper `findTileById()` to match both numeric and string comparisons. This avoids test fragility while still verifying correct behavior.

## Pitfall 4: mergedIds flow through multiple modules

**Problem:** The merge information had to flow through three modules: `grid.js` (processLine/moveGrid) -> `state.js` (performMove) -> `main.js` (handleDirection) -> `renderer.js` (renderGrid). The original code broke this chain at the `performMove` level, where `moveGrid`'s `mergedPositions` return value was simply discarded.

**Solution:** Threaded the `mergedPositions` data through by converting grid coordinates to tile IDs in `performMove()`, then passing the resulting `Set<number>` to the caller. The `main.js` handler then passes it directly to the renderer. This keeps each module's responsibility clear:
- `grid.js` returns grid-level positions (row/col)
- `state.js` converts to tile IDs (post-move grid lookup)
- `renderer.js` uses tile IDs to apply CSS classes

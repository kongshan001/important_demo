# Execution Pitfalls: Tetris (Hot Fix - Iteration 2)

## Pitfall 1: Testing keyboard events with EventTarget

The original `input.test.js` had a no-op test because `EventTarget.dispatchEvent(new Event(...))` does not carry a `.code` property that the input handler reads. The fix was to use `CustomEvent` with `Object.defineProperty` to attach `.code` and `.key` properties to the dispatched event. This pattern works reliably in Node.js with vitest.

## Pitfall 2: DAS timer state after consumeActions(0)

When testing DAS auto-repeat, the initial keydown action must be consumed with `consumeActions(0)` (zero delta time) before advancing time. If we used a non-zero dt on the first consume, the DAS timer would start accumulating prematurely and the test would be non-deterministic.

## Pitfall 3: Avoiding double-replacement in playfield.js

Both `isPieceInHiddenRows` and `hasBlocksInHiddenRows` contained the hardcoded number `2`. The `replace_all` flag could not be used blindly because the number `2` also appeared in other contexts (e.g., array indexing, test comparisons). Each occurrence was replaced individually to ensure only the relevant comparisons were changed.

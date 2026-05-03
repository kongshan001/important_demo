# Execution Pitfalls: Flappy Bird Game (Iteration 2)

## Pitfall 1: document is undefined in Node test environment
- **Problem**: InputManager.bind() calls `document.addEventListener()` directly. In Vitest's Node environment, `document` is undefined, causing `TypeError: Cannot read properties of undefined`.
- **Solution**: Created a mock document object with addEventListener/removeEventListener tracking, and set it as `globalThis.document` in beforeEach hooks. Tests that exercise bind() must set up the mock before calling `input.bind()`.

## Pitfall 2: Three input.test.js tests initially failed
- **Problem**: The tests for "passive:false for touchstart listener", "respond to click events after bind", and "respond to touchstart events after bind" were missing the `globalThis.document = mockDoc` setup before calling `input.bind()`.
- **Solution**: Added the mock document setup to each of those three test cases, consistent with the other bind tests that already had it.

## Pitfall 3: localStorage not available in Node
- **Problem**: Game._loadHighScore() and _saveHighScore() access `localStorage`, which is a browser API unavailable in Node.
- **Solution**: Created a mock localStorage implementation (LocalStorageMock) and assigned it to `globalThis.localStorage` in beforeEach, restoring the original in afterEach.

## Pitfall 4: requestAnimationFrame / cancelAnimationFrame not available in Node
- **Problem**: Game.start() and stop() call `requestAnimationFrame` and `cancelAnimationFrame`.
- **Solution**: Mocked both functions with `vi.fn()` in the game test beforeEach hook, restoring originals in afterEach.

## Pitfall 5: Canvas 2D context mocking complexity
- **Problem**: Game._render() calls renderScene which heavily uses Canvas 2D context methods (createLinearGradient, fillRect, arc, etc.).
- **Solution**: Created a comprehensive mock context with all required methods stubbed. Gradient creation methods return mock objects with addColorStop. This allows _render() to execute without errors.

# Execution Pitfalls: Snake Game -- Iteration 2

## Issues Encountered and Resolutions

### 1. Test Assertion Mismatch on Snake Head Position

**Problem**: Initial test for `createSnake` expected the head (index 0) to be at `Math.floor(COLS/2) = 10`, but the actual implementation places the head at `startX - (initialLength - 1) = 8` for a 3-segment snake.

**Root Cause**: The `createSnake` loop starts with `i = initialLength - 1` and decrements to 0, pushing segments in order from left-most to right-most. Since `snake[0]` is the head, the head ends up at the leftmost position, not at the center.

**Resolution**: Updated test expectations to match the actual implementation behavior. The head position is at `startX - (initialLength - 1)`, and the last segment (tail) is at `startX`. This is consistent with the original `game.js` `resetGame()` function.

### 2. Self-Collision Test Case Incorrect

**Problem**: Initial self-collision test used a 4-segment snake with the collision target at the last index (index 3), which is the tail. The `moveSnake` collision check excludes the tail (`i < snake.length - 1`), so no collision was detected.

**Root Cause**: The collision detection in `moveSnake` intentionally skips the last segment because the tail will be removed on a normal (non-eating) move. The test snake was too short -- the collision target was exactly the tail.

**Resolution**: Changed the test to use a 5-segment snake where the collision target is at index 3 (not the tail at index 4). This properly tests self-collision against a body segment that is not the tail.

### 3. ES Module Path Resolution

**Consideration**: All module imports use relative paths with `.js` extensions (e.g., `import { COLS } from './config.js'`). This is required for ES Module resolution in both browsers and Node.js/Vitest. Omitting the `.js` extension would cause browser import failures.

**Resolution**: Consistently used `.js` extensions in all import statements across all modules.

### 4. Overlay Event Handling

**Consideration**: The overlay needs to support both `click` and `touchstart` events. Using only `click` would have a 300ms delay on some mobile browsers. Using only `touchstart` would miss desktop mouse clicks.

**Resolution**: Implemented both event listeners in `initOverlayInput`. Used `{ passive: false }` for touchstart to allow `preventDefault()`. Both listeners call the same `onSpace` callback. Added `cursor: pointer` to the overlay CSS for visual feedback.

### 5. Responsive Canvas Without Distortion

**Consideration**: Using CSS `max-width: 100%` on the canvas would distort the pixel grid. CSS `width`/`height` on canvas changes the drawing surface, not just the display.

**Resolution**: Used JavaScript-driven `CSS transform: scale()` applied to the `#game-area` container. This scales the visual output without affecting the canvas coordinate system. The `transformOrigin` is set to `top center` for proper alignment. `resizeCanvas()` is called on window resize events.

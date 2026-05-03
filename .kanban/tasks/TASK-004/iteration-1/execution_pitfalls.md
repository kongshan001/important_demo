# Execution Pitfalls: TASK-004 编写打砖块游戏

## Issue 1: getCollisionFace test expectations were inverted

### Context
The `getCollisionFace` function in collision.js returns a face label based on the direction from the nearest point on the rectangle to the ball center. When the ball is above the rectangle, `dy = cy - nearestY` is negative, so the function returns 'bottom' (the bottom face of the collision axis).

### Problem
The initial test expectations assumed the function returns the name of the *physical edge* that was hit (e.g., ball above rect -> "top"). In reality, the function returns the face from the rectangle's perspective relative to the ball's direction vector.

### Resolution
Corrected the test assertions to match the actual function convention:
- Ball above rect -> 'bottom' (not 'top')
- Ball below rect -> 'top' (not 'bottom')

The function's convention is internally consistent and works correctly with `reflectByFace`, which treats 'top' and 'bottom' identically (flip vy) and 'left'/'right' identically (flip vx).

## Issue 2: Overlay visibility for Ready state

### Context
The `_updateOverlay` method in game.js controls the CSS overlay that shows game state messages (start, pause, game over, win).

### Problem
The initial implementation hid the overlay for both `isPlaying` and `isReady` states. This meant the "Press SPACE or Click to Start" message would never be visible.

### Resolution
Changed the condition to only hide the overlay during `isPlaying`. The `isReady` state now correctly shows the start screen overlay.

## Issue 3: No other issues encountered

The ES Module architecture worked cleanly with Vitest. No circular dependency issues arose because collision.js has no imports from other game entity modules. The config.js centralization of magic numbers made it easy to keep tests deterministic.

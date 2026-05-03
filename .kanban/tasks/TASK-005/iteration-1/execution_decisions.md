# Execution Decisions: Flappy Bird Game

## Technical Decisions

### 1. Fixed Logical Coordinate System (400x600)
**Decision:** Use a fixed 400x600 coordinate system for all game logic, regardless of actual canvas pixel size.
**Rationale:** Simplifies all physics, collision, and rendering calculations. The CSS scales the canvas visually. This separates game logic from display concerns and ensures consistent behavior across different screen sizes.

### 2. DeltaTime-Based Physics with 50ms Cap
**Decision:** Calculate `dt` from `requestAnimationFrame` timestamps, capped at 50ms (0.05s).
**Rationale:** Ensures frame-rate independence -- the game behaves the same whether running at 60fps or 30fps. The cap prevents physics explosions when the browser tab is backgrounded and then resumed (which could cause a very large dt).

### 3. Pure Functions for Physics and Collision
**Decision:** Implement gravity and collision as side-effect-free pure functions that return new state objects.
**Rationale:** Makes the functions trivially testable (no mocking needed), predictable, and composable. The Bird class wraps these pure functions and manages its own mutable state. This separation allows the same physics functions to be tested independently of the game loop.

### 4. State Machine with Validated Transitions
**Decision:** Implement a formal state machine that validates state transitions and supports enter/exit callbacks.
**Rationale:** Prevents illegal state transitions (e.g., GAME_OVER directly to PLAYING). The callback pattern allows different game systems to react to state changes without tight coupling to the Game class.

### 5. Unified Input Manager
**Decision:** Abstract keyboard (Space), mouse click, and touch start into a single `isJumpRequested()` / `consumeJump()` interface.
**Rationale:** Simplifies the game loop -- it only needs to check one method. The consume pattern prevents a single input event from being processed multiple times per frame. Touch events have `preventDefault()` to avoid scroll interference on mobile.

### 6. Parallax Background Layers with Pre-Generated Data
**Decision:** Pre-generate star positions, cloud shapes, and cityscape buildings at module load time rather than every frame.
**Rationale:** Avoids per-frame allocation and random number generation, improving performance. The parallax effect is achieved by applying different scroll speed multipliers to each layer's offset.

### 7. Particle Count Hard Cap (50)
**Decision:** Enforce a maximum of 50 active particles at any time.
**Rationale:** Prevents particle accumulation from degrading frame rate. The `spawn()` method checks available slots before creating particles. Death explosions use 25 particles, celebrations use 10, so there is always room for the next effect.

### 8. Canvas-Based Rendering (No DOM Manipulation)
**Decision:** All visual output through Canvas 2D API, including text. No innerHTML or DOM manipulation.
**Rationale:** Meets the requirement of zero innerHTML usage. Canvas rendering is more performant for a game than DOM manipulation. Text is rendered via `ctx.fillText()` with `textContent`-equivalent behavior.

### 9. Difficulty Curve Implementation
**Decision:** Linear scaling starting at score 5, with speed incrementing by 8 px/s per point and gap shrinking by 2 px per point.
**Rationale:** Provides a smooth, gradual difficulty increase. The linear approach avoids sudden jumps. Minimum gap (100px) and maximum speed (350 px/s) caps ensure the game remains playable at high scores.

### 10. LocalStorage for High Score with Try-Catch
**Decision:** Wrap localStorage access in try-catch blocks.
**Rationale:** localStorage may be unavailable in certain browser contexts (private browsing, storage quota exceeded, disabled cookies). The game degrades gracefully by defaulting to high score 0.

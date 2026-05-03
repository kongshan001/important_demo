# Execution Decisions: Snake Game -- Iteration 2

## Technical Decisions

### 1. Pure Function Approach for Core Logic Modules

**Decision**: All core logic modules (snake.js, food.js, state.js) use pure functions that take input and return new data, rather than using classes with mutable state.

**Rationale**:
- Pure functions are trivially testable -- no setup/teardown of instance state needed.
- No hidden dependencies or shared mutable state.
- Each function call is independent, making test assertions straightforward.
- The main.js module holds all mutable state and coordinates calls to pure functions.

**Trade-off**: Slightly more verbose call sites (passing parameters explicitly), but the testability benefit far outweighs this.

### 2. Factory Function for Renderer

**Decision**: The renderer uses a factory function (`createRenderer(canvas)`) that captures the canvas context in a closure and returns an object with rendering methods.

**Rationale**:
- Keeps the canvas dependency contained within the factory.
- Methods like `drawSnake(segments, direction)` accept their data as parameters instead of reading global state.
- The returned object provides a clean API surface.
- Allows creating multiple renderers for different canvases if needed in the future.

### 3. Callback-Based Input Architecture

**Decision**: Input module functions accept handler objects (`{ onDirection, onSpace }`) as callbacks rather than importing game state directly.

**Rationale**:
- Complete decoupling between input handling and game logic.
- Input module is testable in isolation (could mock handlers).
- Makes it easy to rebind controls or add new input sources.
- The main.js module defines the handler callbacks and connects input to game state.

### 4. THEME Object with Computed Body Color

**Decision**: The THEME object includes a method `snakeBody(index, total)` that computes the gradient color for each body segment, rather than storing static color values.

**Rationale**:
- The original game.js used a computed gradient (`rgb(34, green, 94)`) for body segments.
- Making this a method on THEME keeps the color computation centralized.
- Future themes could override this method with different gradient logic.
- Static colors would not capture the per-segment fade effect.

### 5. CSS Transform for Responsive Scaling

**Decision**: Used JavaScript-driven CSS `transform: scale()` for responsive canvas scaling, rather than CSS `max-width` or `width: 100%` on the canvas element.

**Rationale**:
- CSS `width`/`height` on a `<canvas>` element changes the rendering resolution, causing blurry or distorted output.
- CSS `transform: scale()` only affects visual display size, preserving the crisp pixel rendering.
- The canvas coordinate system remains at `CANVAS_WIDTH x CANVAS_HEIGHT` pixels.
- JavaScript calculation ensures precise scaling to fit the container width.

### 6. Overlay cursor:pointer for Discoverability

**Decision**: Added `cursor: pointer` to the `.overlay` CSS class.

**Rationale**:
- On desktop, this provides a visual hint that the overlay is clickable.
- Without it, users might not realize they can click/tap to start or pause.
- The overlay text still says "Press SPACE" but the cursor encourages mouse/touch interaction.

### 7. Vitest with Node Environment (Not jsdom)

**Decision**: Configured Vitest with `environment: 'node'` instead of `jsdom`.

**Rationale**:
- Core logic modules (snake.js, food.js, state.js) have zero DOM dependencies.
- Using `jsdom` would add unnecessary overhead (2-3x slower test startup).
- renderer.js and input.js depend on DOM APIs but are not unit-tested (they are integration-level components).
- If renderer/input tests are needed in the future, they can use a separate Vitest project or jsdom for those specific files.

# Execution Decisions: Flappy Bird Game (Iteration 2)

## Decision 1: Deterministic window rendering (Bug 6 fix)
- **Context**: background.js drawCityscape() called Math.random() inside the render loop, causing building windows to flicker randomly every frame.
- **Options considered**:
  1. Pre-generate window patterns at module load time (like stars and clouds)
  2. Use a deterministic hash function based on building index and window position
- **Decision**: Option 2 -- deterministicRandom() using a sine-based hash
- **Rationale**: The window pattern depends on the scrolled x position of each building, which changes per frame. Pre-generating would require storing patterns per building and per window position. A deterministic hash is simpler, has no storage overhead, and produces stable visual output per building regardless of scroll position. The sine hash `sin(a * 12.9898 + b * 78.233) * 43758.5453` is a well-known GLSL technique that produces good pseudo-random distribution.

## Decision 2: Remove unused newScore variable entirely (Bug 7 fix)
- **Context**: PipeManager.update() declared `let newScore = 0` and returned it, but never actually incremented it. Scoring is handled by the separate checkScore() method.
- **Options considered**:
  1. Implement auto-scoring inside update() to make newScore meaningful
  2. Remove the dead code entirely
- **Decision**: Option 2 -- remove the variable and the return statement
- **Rationale**: The scoring responsibility is clearly in checkScore() which is called separately from the Game class. Adding scoring logic to update() would create a dual-path responsibility. The update() method's job is to scroll, remove off-screen pipes, and spawn new ones. Keeping a single clear responsibility is better architecture.

## Decision 3: Direct unit test approach for InputManager
- **Context**: InputManager uses document.addEventListener and canvas.addEventListener for browser event binding.
- **Options considered**:
  1. Use jsdom environment in vitest.config.js for DOM support
  2. Mock document and canvas manually with tracking objects
- **Decision**: Option 2 -- manual mocks with tracking objects
- **Rationale**: Using jsdom would change the test environment for all tests (currently set to 'node'). Manual mocks give us precise control over event listener registration, allow us to verify listener counts and options, and let us fire events programmatically for integration tests. The mock approach is more explicit and doesn't require environment changes.

## Decision 4: Focus game.test.js on error handling paths
- **Context**: The game.js module is complex and orchestrates all subsystems. Full integration testing would require extensive mocking.
- **Decision**: Focus the game.test.js tests specifically on the error handling paths called out in the QA feedback: localStorage try/catch, dt upper limit, and construction/start/stop correctness.
- **Rationale**: Core game logic (collision, scoring, state transitions) is already thoroughly tested in dedicated test files (collision.test.js, pipe.test.js, state.test.js, score.test.js). The game.test.js complements these by covering the orchestration layer's error resilience, which was the specific gap identified by QA.

## Decision 5: Ground getBoundingBox regression test
- **Context**: The ground.js width bug (CANVAS_HEIGHT instead of CANVAS_WIDTH) was a real defect.
- **Decision**: Included an explicit regression test: `expect(box.width).not.toBe(CANVAS_HEIGHT)`.
- **Rationale**: This ensures that if the bug is ever reintroduced, the test will fail with a clear signal. This is a standard regression testing practice for fixed bugs.

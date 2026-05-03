# Execution Decisions: Space Invaders Game (TASK-011)

## Architecture Decisions

### 1. Separation of gameState.js from game.js
**Decision:** Split game state management into two layers:
- `gameState.js` -- Pure functions for state manipulation (movePlayer, playerShoot, updateBullets, etc.)
- `game.js` -- Impure orchestrator that manages the state machine, particle system, and ties pure functions together.

**Rationale:** This allows the pure state functions to be tested independently without mocking, while the game controller handles side effects (DOM, localStorage, state machine transitions). Matches the existing project pattern of separating pure logic from orchestration.

### 2. Immutable State Updates
**Decision:** All core functions in gameState.js return new state objects rather than mutating existing ones.

**Rationale:** Makes collision processing and update chains predictable and testable. Each function produces a deterministic output for a given input. The game controller replaces its internal state reference with the returned value.

### 3. Screen Position Computation
**Decision:** Alien screen positions are computed on-demand from grid position + formation offsets, then stored on the alien objects during updateFormation().

**Rationale:** This dual approach allows collision detection to use pre-computed positions (fast) while formation logic works with grid coordinates (clean). The computation happens once per frame in updateFormation rather than per-collision-check.

### 4. Collision Event System
**Decision:** `processCollisions()` returns both the new state and an array of event strings ('alien_destroyed', 'player_hit', 'ufo_destroyed', 'aliens_reached_bottom').

**Rationale:** The game controller needs to react to specific collision outcomes (e.g., trigger game over on player_hit when lives reach 0, start respawn sequence otherwise). The event array pattern decouples detection from response without requiring callbacks.

### 5. Particle System as Injected Dependency
**Decision:** The particle system is passed to `processCollisions()` as a parameter rather than being a global or imported singleton.

**Rationale:** Allows gameState.js to remain pure-ish (the particle mutations are side effects, but they are isolated to the injected particle system). In tests, null can be passed to skip particle effects.

### 6. Config-Driven Rendering
**Decision:** All rendering parameters (colors, sizes, positions, opacities) are imported from config.js. No hardcoded numbers in renderer.js.

**Rationale:** Consistent with project convention. Makes it trivial to reskin or resize the game by changing config values only.

### 7. Touch Control Strategy
**Decision:** Touch buttons dispatch synthetic keyboard events via the existing input system rather than implementing a parallel input path.

**Rationale:** Minimizes code duplication. The main.js touch setup translates touch interactions into the same keydown/keyup events the game already handles.

### 8. Canvas Size (480x560)
**Decision:** Used a 480x560 canvas, wider and taller than typical to accommodate the 11-column formation (472px grid width) with minimal padding.

**Rationale:** The classic 11-column formation at 32px max alien width + 12px padding requires 472px. The 480px width provides 4px padding on each side. The 560px height provides enough space for HUD, formation, shields, and player.

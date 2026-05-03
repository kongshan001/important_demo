# Execution Decisions: Sokoban Game - Iteration 2

## Decision 1: Event tracking via separate fields instead of property mutation

**Context**: The original implementation mutated the immutable game state object by setting `gameState._boxOnTarget` and `gameState._levelComplete` as temporary properties. This broke the pure function principle.

**Decision**: Introduced `pendingBoxOnTarget` and `pendingLevelComplete` as private fields inside the `createGame` closure. Added `consumeBoxOnTarget()` and `consumeLevelComplete()` APIs that return and clear the pending events.

**Rationale**: This keeps game state truly immutable (as returned by `movePlayer()`), while still providing a mechanism for the main loop to detect and respond to events. The consume pattern is explicit -- the caller must actively retrieve events, preventing accidental double-processing.

## Decision 2: Simplified history undo/redo API

**Context**: The original history API required callers to manually call `history.undo()` and then `history.pushRedo(currentState)` separately. This was error-prone and not intuitive.

**Decision**: Modified `undo(currentState)` to automatically save the current state to the redo stack when called. Similarly, `redo(currentState)` automatically saves to the undo stack. The `pushRedo()` method was retained for backward compatibility but marked as deprecated.

**Rationale**: The caller already has the current state available at the point of calling undo/redo. Passing it in is natural and eliminates the need for a separate pushRedo step. The old tests that use `pushRedo` still pass, ensuring no regression.

## Decision 3: Raw keydown handler for digit keys and Enter

**Context**: The input manager maps keyboard keys to ACTION constants, but digit keys (1-9) and Enter are not mapped to actions. They need special handling in level-select and level-complete states.

**Decision**: Added a separate `setupRawKeyHandler()` function that listens for raw keydown events on `window`. It checks the current game state and handles digit keys in LEVEL_SELECT and Enter in LEVEL_COMPLETE. This is separate from the input manager's action-based system.

**Rationale**: Digit keys and Enter are context-sensitive (they do different things in different states), while the input manager maps keys to actions universally. Keeping them separate avoids polluting the action system with state-dependent behavior.

## Decision 4: Canvas-drawn lock icon instead of Unicode emoji

**Context**: The original lock icon used the Unicode character U+1F512 (lock emoji), which may not render correctly on all platforms (especially some Linux systems and older browsers).

**Decision**: Replaced with a `drawLockIcon()` function that uses canvas primitives: arc for the shackle, fillRect for the body, and small shapes for the keyhole.

**Rationale**: Canvas drawing is universally supported and produces consistent results across platforms. The visual quality is comparable to a simple emoji.

## Decision 5: Fade transition via renderer state

**Context**: The level fade transition was requested (FR-021) and the config already had `LEVEL_FADE_DURATION`.

**Decision**: Implemented fade state within the renderer: `startFadeOut(callback)`, `startFadeIn()`, and `isFading()`. The `draw()` method calls `updateAndDrawFade(dt)` which manages the alpha overlay. The callback pattern allows the caller to execute logic (level switch) at the midpoint of the transition.

**Rationale**: The fade transition is a visual effect that belongs in the renderer. The callback pattern cleanly separates the visual transition from the game logic. The `isFading()` guard prevents multiple simultaneous transitions.

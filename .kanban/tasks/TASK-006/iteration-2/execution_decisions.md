# Execution Decisions: Tetris (Hot Fix - Iteration 2)

## Decision 1: INPUT_CONFIG as a grouped object (not flat constants)

The DAS_DELAY and DAS_RATE constants were placed into an `INPUT_CONFIG` object rather than exported as flat constants. This is consistent with the existing `PARTICLE_CONFIG` pattern in config.js and keeps input-related tuning parameters grouped for discoverability.

## Decision 2: console.warn in game.js catch block

Instead of merely adding a descriptive comment to the empty catch block, we added a `console.warn` call with the error message. This ensures the failure is observable during development without crashing the game. The `console.warn` is guarded by a `typeof console !== 'undefined'` check to remain safe in SSR or sandboxed environments.

## Decision 3: Using Object.defineProperty for CustomEvent tests

Rather than restructuring the input manager to accept injected event objects (which would change the production API), we used `Object.defineProperty` on `CustomEvent` instances to simulate keyboard events with `.code` properties. This keeps the fix minimal and does not alter the public interface of `createInputManager`.

## Decision 4: New DAS tests validate real behavior

Two new tests were added (DAS auto-repeat and DAS stop-on-release) that exercise actual DAS behavior through the config constants. This ensures the INPUT_CONFIG migration is not just syntactic but functionally verified.

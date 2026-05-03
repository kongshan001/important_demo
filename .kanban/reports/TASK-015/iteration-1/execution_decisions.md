# Execution Decisions: TASK-015 Iteration 1, ST-002

## Decision 1: scheduleEvent callback-based API

**Choice**: `scheduleEvent(key, delay, fireFn)` with a callback parameter

**Alternatives considered**:
- `scheduleEvent(eventType, key, payload)` that always calls `broadcastSSE` -- simpler but would require separate scheduling logic for task diff detection (since diffing needs to read files and compare before broadcasting)

**Rationale**: The task watcher needs to run `diffAndBroadcastTasks()` on debounce fire, not just `broadcastSSE`. Using a callback allows each watcher to specify its own fire behavior while sharing the debounce logic. The config/workflow watchers can simply pass `() => broadcastSSE(...)` while the tasks watcher passes `() => diffAndBroadcastTasks()`.

## Decision 2: No debounce for config/workflow watchers

**Choice**: Config.json and workflow.json watchers broadcast immediately without debounce

**Alternatives considered**:
- Apply the same 150ms debounce to all watchers
- Use a separate shorter debounce (e.g., 50ms)

**Rationale**: These files rarely change in bursts (unlike task files during FSM execution). The full file content is read and sent immediately, which is cheap for small JSON files. Debouncing would add unnecessary latency for no benefit.

## Decision 3: Task diff uses selected fields only

**Choice**: `readAllTasks()` reads only id, status, phase, phase_lock, iteration, updated_at for comparison

**Alternatives considered**:
- Compare full JSON file content
- Compute and compare file hashes

**Rationale**: Comparing selected fields is sufficient to detect meaningful state changes (status transitions, phase changes, iteration increments). It avoids false positives from insignificant metadata changes (e.g., token_used increments) and is cheaper than reading full file content or computing hashes.

## Decision 4: KANBAN_ROOT as a separate constant

**Choice**: Added `KANBAN_ROOT = path.resolve(__dirname, '..')` alongside existing `PROJECT_ROOT`

**Alternatives considered**:
- Use `path.join(PROJECT_ROOT, '.kanban')` everywhere
- Derive all paths from PROJECT_ROOT

**Rationale**: Having a dedicated `KANBAN_ROOT` constant makes the watcher code more readable and avoids repetitive `path.join(PROJECT_ROOT, '.kanban', ...)` calls. It also clarifies the semantic distinction: PROJECT_ROOT points to the Git project root, KANBAN_ROOT points to the .kanban/ directory. Both are derived from __dirname and are correct for the migrated location.

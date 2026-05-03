# Execution Pitfalls: TASK-015 Iteration 1, ST-002

## Pitfalls Encountered

### P-001: macOS lacks `timeout` command
- **Context**: Attempted to use `timeout` to limit server process lifetime during testing
- **Impact**: Shell command failed with "command not found: timeout"
- **Resolution**: Used background process with `kill` instead of `timeout`

### P-002: First edit attempt produced dead code blocks
- **Context**: Initial approach tried to patch `scheduleEvent` (a `const`) after definition using block-scoped reassignments
- **Impact**: Left dead code blocks (lines 192-204) in server.js that did nothing
- **Resolution**: Rewrote the entire file with a clean implementation. Changed `scheduleEvent` signature to accept a callback function (`fireFn`) instead of event type + payload, which eliminated the need for any post-definition patching

### P-003: fs.watch `touch` does not reliably trigger on macOS
- **Context**: Testing file watchers by running `touch` on a task file did not produce a `tasks:refresh` event
- **Impact**: Initially appeared that the tasks watcher was not working
- **Resolution**: Used actual file content modification (Node.js script to parse, modify updated_at, and write back) which reliably triggers the watcher. This is the expected usage pattern (kanban FSM writes task files, not just touches them)

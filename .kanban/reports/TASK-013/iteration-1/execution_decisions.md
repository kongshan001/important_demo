# Execution Decisions: TASK-013 Iteration 1

## Technical Decisions

### Decision 1: CSS Custom Properties on `:root` vs per-component
- **Choice**: Define all theme variables globally in `:root` and `[data-theme='dark']`
- **Rationale**: Centralized variable management makes it easy to maintain consistency and add new themes later. Per-component scoping would require duplicating variable definitions across many selectors.
- **Trade-off**: All variables are loaded even for unused components, but CSS overhead is negligible.

### Decision 2: Theme applied via `data-theme` on `<html>` element
- **Choice**: Set `data-theme` attribute on `document.documentElement` rather than `<body>`
- **Rationale**: The `<html>` element is the root for CSS custom property inheritance. Setting it there ensures all elements, including those potentially outside `<body>` (like overlays), receive the theme variables.
- **Alternative considered**: CSS class toggle (`.dark-theme`) on `<body>` -- rejected because `data-*` attributes are more semantically appropriate for state.

### Decision 3: Recursive `renderJSON` instead of regex-based `syntaxHighlight`
- **Choice**: Complete rewrite of JSON rendering to use recursive tree traversal
- **Rationale**: The original `syntaxHighlight` used regex on a stringified JSON, which cannot produce structured HTML with collapsible containers. A recursive approach naturally produces nested DOM structures.
- **Trade-off**: Slightly more code, but enables proper collapse/expand with parent-child DOM relationships.

### Decision 4: Event delegation for JSON collapse
- **Choice**: Single `@click` handler on `.json-viewer` container using `e.target.closest('.json-collapsible')`
- **Rationale**: With Vue's `v-html`, the rendered HTML is not managed by Vue's template system. Adding individual handlers via `onclick` attributes would couple JS and HTML. Event delegation is cleaner and works with dynamically rendered content.
- **Trade-off**: None significant -- event delegation is the standard pattern for this use case.

### Decision 5: `buildFileTree` as standalone function in DocReader.js
- **Choice**: Utility function defined at module scope rather than as a component method
- **Rationale**: The tree building is pure logic with no dependency on Vue reactivity. Module-scope keeps it testable and separate from component concerns.
- **Alternative considered**: Extract to `utils/fileTree.js` -- rejected to avoid creating new files per the task constraints.

### Decision 6: Filter state stored in URL hash query parameters
- **Choice**: `#/board?search=tic&phase=execute,archive` format using `URLSearchParams`
- **Rationale**: URL-based state enables shareable filtered views and browser back/forward navigation. Using hash query params avoids full page reloads.
- **Implementation**: `history.replaceState` used to update URL without adding history entries for each keystroke.

### Decision 7: Report card expand/collapse default state
- **Choice**: Report cards default to expanded (not collapsed)
- **Rationale**: The structured evaluation report (FR-001) is the highest priority feature. Users should see the content immediately without extra clicks. Collapsing is available for when users want to focus on specific roles.

### Decision 8: Mobile sidebar as slide-in overlay
- **Choice**: Fixed-position sidebar with `transform: translateX(-100%)` and slide-in via `.sidebar-open` class
- **Rationale**: This approach avoids layout shifts and provides smooth animation. The overlay backdrop makes it clear the sidebar is a temporary layer.
- **Alternative considered**: Absolute positioning within a relative container -- rejected because it can cause scroll issues on mobile.

### Decision 9: Two-level explicit nesting for file tree template
- **Choice**: Handle root-level directories and one level of subdirectories explicitly in the Vue template
- **Rationale**: The current project documentation structure only has 1-2 levels of directory nesting. A fully recursive component would require dynamic component registration, adding complexity for no practical benefit.
- **Trade-off**: If doc structures become deeply nested in the future, the template would need updating.

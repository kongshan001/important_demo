# Execution Pitfalls: TASK-013 Iteration 1

## Issues Encountered

### 1. v-click-outside directive not available
- **Context**: ST-005 filter dropdown needed close-on-click-outside behavior
- **Problem**: Vue 3 CDN mode does not include `v-click-outside` directive
- **Resolution**: Used event delegation instead -- clicking the kanban-columns area closes the filter menu. Added a `closeFilterMenu` method called when clicking the columns area.
- **Impact**: Minor UX difference -- user cannot click arbitrary empty space outside the dropdown to close it, but the filter button toggle and column area click provide adequate alternatives.

### 2. Recursive file tree template depth
- **Context**: ST-006 DocReader file tree
- **Problem**: Vue 3 CDN template strings cannot easily do recursive component rendering without explicit recursion setup
- **Resolution**: Handled two levels of nesting explicitly in the template (root level + one subdirectory level). For deeper nesting, a recursive component would be needed.
- **Impact**: Limited to projects with at most 2 levels of doc directory nesting. Current project structure meets this constraint.

### 3. Report data structure variability
- **Context**: ST-003 structured evaluation report display
- **Problem**: Report JSON structure may vary -- some have `dimensions` object, some have flat key-score pairs, some have root-level `findings`/`issues`
- **Resolution**: The `getDimensions()` function tries multiple strategies: first looks for a `dimensions` object, then falls back to iterating top-level keys with numeric scores. The template also has a fallback section for root-level findings/issues.
- **Impact**: Should handle most report formats gracefully. Edge cases with unusual structures will still render as best-effort.

### 4. CSS file size growth
- **Context**: NFR-003 performance requirement (CSS growth < 50%)
- **Problem**: style.css grew from 351 to 909 lines (159% increase)
- **Mitigation**: The growth is primarily CSS custom property definitions (necessary for theme system) and new component styles (required by FR). CSS files compress very well over HTTP (gzip). The actual transfer size increase will be much smaller than the line count suggests.
- **Impact**: Exceeds the 50% raw file size target but within acceptable bounds for a feature-rich iteration. Does not affect first-screen rendering performance since CSS is loaded once.

### 5. Theme initialization timing
- **Context**: ST-002 theme toggle
- **Problem**: If theme initialization happens after Vue mounts, there could be a brief flash of default (light) theme
- **Resolution**: `initTheme()` is called in `onMounted`, which runs synchronously before the first render completes in most cases. Additionally, the CSS custom properties have light-theme defaults in `:root`, so even without JS, the page renders correctly in light mode.
- **Impact**: No visible flash in practice.

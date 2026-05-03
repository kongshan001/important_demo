# Visualization Dashboard Design

**Date:** 2026-05-03
**Status:** Approved
**Scope:** Add a web-based visualization dashboard to the kanban orchestration project

## Goal

Provide a local web interface for viewing kanban task status, JSON configuration files, and markdown documentation. The UI serves as both a developer management tool and a demo/showcase page, styled after Multica's clean board view.

## Architecture

```
dashboard/
├── server.js              ← Express server (API + static files)
├── package.json           ← Dependencies: express, marked, highlight.js
├── index.html             ← SPA entry (Vue 3 via CDN, no build step)
├── css/
│   └── style.css          ← Global styles (light Multica theme)
└── js/
    ├── app.js             ← Vue app entry + hash-based routing
    ├── components/
    │   ├── KanbanBoard.js  ← Board view (4-column FSM layout)
    │   ├── ConfigViewer.js ← JSON config viewer with tabs
    │   └── DocReader.js    ← Markdown document reader
    └── utils/
        └── api.js          ← Fetch wrapper for API calls
```

**Data flow:** Local filesystem (.kanban/, docs/) → Express REST API → Vue 3 frontend (fetch → component render).

## Tech Stack

- **Backend:** Node.js Express — serves static files and provides REST API
- **Frontend:** Vue 3 via CDN (no build tools, no bundler)
- **Markdown rendering:** marked + highlight.js for syntax highlighting in code blocks
- **JSON display:** Custom syntax-highlighted viewer with fold/collapse support

Rationale: The project already uses Node.js. Vue 3 CDN mode requires zero build configuration and keeps the dashboard self-contained.

## UI Design

### Layout

Multica-inspired two-panel layout:

- **Sidebar** (220px, light gray #f8f9fa): Project name, navigation links (Overview, Board, Config, Docs), footer with completion stats
- **Main content** (white): Top breadcrumb bar with action buttons, content area switches by route

### Three Modules

**1. Board (Kanban Dashboard)**

Four columns matching the FSM workflow phases:

| Column | Color | FSM Phase | Shows |
|--------|-------|-----------|-------|
| PLAN | Gray (#9ca3af) | `plan` | Tasks awaiting execution |
| EXECUTE | Orange (#f59e0b) | `execute` | Tasks currently running |
| EVALUATE | Green (#10b981) | `evaluate` | Tasks under review |
| ARCHIVE | Blue (#3b82f6) | `archive` | Completed tasks |

Each task card displays: task ID (e.g. TASK-010), title, status badge (colored pill), agent avatar (robot icon). Archive cards also show the final score. Clicking a card opens a detail panel with evaluation reports, iteration history, and scores.

Top bar includes breadcrumb navigation (Dashboard / Board) and action buttons (Filter, + New Task).

**2. Config (JSON Viewer)**

Tab-based interface for switching between config files:
- `config.json` — Project settings
- `workflow.json` — FSM workflow definition
- Per-task JSON files (e.g. TASK-001.json, TASK-002.json)

Each file displayed with syntax highlighting (color-coded keys/values) and fold/collapse support for nested objects. Dark code editor background (#1e1e2e) with Catppuccin-style colors.

**3. Docs (Document Reader)**

Left panel: file tree listing all markdown files under `docs/`. Right panel: rendered markdown content with styled headings, tables, code blocks, and links.

## API Endpoints

| Endpoint | Purpose |
|----------|---------|
| `GET /api/config` | Read `.kanban/config.json` |
| `GET /api/workflow` | Read `.kanban/workflow.json` |
| `GET /api/tasks` | List all tasks with status summary |
| `GET /api/tasks/:id` | Single task detail + evaluation reports |
| `GET /api/docs` | List all markdown files under `docs/` |
| `GET /api/docs/:path` | Read and render markdown file as HTML |

All endpoints read from the local filesystem relative to the project root. No database, no state persistence — the dashboard is a read-only viewer.

## Design Principles

- **Read-only:** The dashboard views data, it does not modify `.kanban/` state
- **Zero build step:** Vue 3 via CDN, no npm build, no webpack
- **Self-contained:** All frontend code lives under `dashboard/`, launched with `node dashboard/server.js`
- **Light theme:** White background, light gray sidebar, matching Multica's visual style
- **Responsive cards:** Task cards with clear visual hierarchy (ID → title → status → avatar)

## Out of Scope

- Game showcase/gallery (explicitly excluded per user feedback)
- Write operations (creating/editing tasks, modifying configs)
- Authentication or multi-user support
- Real-time updates (page refresh is sufficient)
- Production deployment (local development only)

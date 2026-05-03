const express = require('express');
const fs = require('fs');
const path = require('path');
const { marked } = require('marked');
const DOMPurify = require('isomorphic-dompurify');

const app = express();
const PORT = process.env.PORT || 3000;
const PROJECT_ROOT = path.resolve(__dirname, '../..');
const KANBAN_ROOT = path.resolve(__dirname, '..'); // .kanban/

app.use(express.static(__dirname));

// ============================================================
// SSE (Server-Sent Events) — real-time push to dashboard
// ============================================================

const sseClients = new Set();

/** Broadcast a named SSE event to every connected client. */
function broadcastSSE(eventType, data) {
  const payload = `event: ${eventType}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of sseClients) {
    client.write(payload);
  }
}

/**
 * Debounced event scheduler.
 * If the same *key* fires again within the delay window the previous
 * timer is cancelled and replaced — guarantees at most one broadcast
 * per burst.
 */
const pendingEvents = new Map();
function scheduleEvent(key, delay, fireFn) {
  const existing = pendingEvents.get(key);
  if (existing) clearTimeout(existing.timer);
  pendingEvents.set(key, {
    timer: setTimeout(() => {
      pendingEvents.delete(key);
      fireFn();
    }, delay),
    fireFn
  });
}

// --- Task cache for diff detection ---
let cachedTasks = [];

/** Read every task file under .kanban/tasks/ and return a summary array. */
function readAllTasks() {
  const tasksDir = path.join(KANBAN_ROOT, 'tasks');
  if (!fs.existsSync(tasksDir)) return [];
  const files = fs.readdirSync(tasksDir).filter(f => f.endsWith('.json'));
  return files.map(f => {
    try {
      const data = JSON.parse(fs.readFileSync(path.join(tasksDir, f), 'utf-8'));
      return {
        id: data.id || f.replace('.json', ''),
        status: data.status,
        phase: data.phase,
        phase_lock: data.phase_lock,
        iteration: data.iteration,
        updated_at: data.updated_at
      };
    } catch (_) { return null; }
  }).filter(Boolean);
}

/** Compare cached and current task lists, emit granular events. */
function diffAndBroadcastTasks() {
  const current = readAllTasks();
  const cachedMap = new Map(cachedTasks.map(t => [t.id, t]));
  const currentMap = new Map(current.map(t => [t.id, t]));

  const created = [];
  const updated = [];
  const archived = [];

  // Detect created & updated
  for (const task of current) {
    const prev = cachedMap.get(task.id);
    if (!prev) {
      created.push(task.id);
    } else if (
      prev.status !== task.status ||
      prev.phase !== task.phase ||
      prev.phase_lock !== task.phase_lock ||
      prev.iteration !== task.iteration ||
      prev.updated_at !== task.updated_at
    ) {
      updated.push(task.id);
    }
  }
  // Detect removed / archived
  for (const task of cachedTasks) {
    if (!currentMap.has(task.id)) {
      archived.push(task.id);
    }
  }

  if (created.length > 0 || updated.length > 0 || archived.length > 0) {
    broadcastSSE('tasks:refresh', current);
  }

  cachedTasks = current;
}

// ============================================================
// SSE endpoint
// ============================================================
app.get('/api/events', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no'
  });

  // Send an initial connected event so the client knows it is live.
  res.write(`event: connected\ndata: ${JSON.stringify({ time: Date.now() })}\n\n`);

  sseClients.add(res);

  // Heartbeat every 30 seconds to keep the connection alive through proxies.
  const heartbeat = setInterval(() => {
    res.write(': heartbeat\n\n');
  }, 30000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
});

// ============================================================
// File watchers (started alongside the server)
// ============================================================
const watchers = [];

function setupWatchers() {
  // Initialise the task cache so the first watch callback can diff.
  cachedTasks = readAllTasks();

  // 1. Watch .kanban/tasks/ directory
  const tasksDir = path.join(KANBAN_ROOT, 'tasks');
  if (fs.existsSync(tasksDir)) {
    const w = fs.watch(tasksDir, (eventType, filename) => {
      if (!filename || !filename.endsWith('.json')) return;
      scheduleEvent('tasks-dir', 150, () => {
        diffAndBroadcastTasks();
      });
    });
    watchers.push(w);
  }

  // 2. Watch .kanban/reports/ (recursive)
  const reportsDir = path.join(KANBAN_ROOT, 'reports');
  if (fs.existsSync(reportsDir)) {
    const w = fs.watch(reportsDir, { recursive: true }, (eventType, filename) => {
      if (!filename) return;
      scheduleEvent('reports-dir', 150, () => {
        broadcastSSE('reports:changed', { filename });
      });
    });
    watchers.push(w);
  }

  // 3. Watch config.json
  const configPath = path.join(KANBAN_ROOT, 'config.json');
  if (fs.existsSync(configPath)) {
    const w = fs.watch(configPath, () => {
      try {
        const data = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        broadcastSSE('config:changed', { file: 'config.json', data });
      } catch (_) { /* ignore read errors during mid-write */ }
    });
    watchers.push(w);
  }

  // 4. Watch workflow.json
  const workflowPath = path.join(KANBAN_ROOT, 'workflow.json');
  if (fs.existsSync(workflowPath)) {
    const w = fs.watch(workflowPath, () => {
      try {
        const data = JSON.parse(fs.readFileSync(workflowPath, 'utf-8'));
        broadcastSSE('config:changed', { file: 'workflow.json', data });
      } catch (_) { /* ignore read errors during mid-write */ }
    });
    watchers.push(w);
  }
}

// ============================================================
// Graceful shutdown
// ============================================================
function shutdown(signal) {
  console.log(`\nReceived ${signal}, shutting down gracefully...`);

  // Close all SSE client connections
  for (const client of sseClients) {
    client.end();
  }
  sseClients.clear();

  // Close file watchers
  for (const w of watchers) {
    w.close();
  }

  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// ============================================================
// REST API endpoints (original, unchanged)
// ============================================================

// --- API: read config.json ---
app.get('/api/config', (req, res) => {
  try {
    const configPath = path.join(PROJECT_ROOT, '.kanban', 'config.json');
    const data = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read config.json' });
  }
});

// --- API: read workflow.json ---
app.get('/api/workflow', (req, res) => {
  try {
    const workflowPath = path.join(PROJECT_ROOT, '.kanban', 'workflow.json');
    const data = JSON.parse(fs.readFileSync(workflowPath, 'utf-8'));
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read workflow.json' });
  }
});

// --- API: list all tasks ---
app.get('/api/tasks', (req, res) => {
  try {
    const tasksDir = path.join(PROJECT_ROOT, '.kanban', 'tasks');
    if (!fs.existsSync(tasksDir)) {
      return res.json([]);
    }
    const files = fs.readdirSync(tasksDir).filter(f => f.endsWith('.json'));
    const tasks = files.map(f => {
      const data = JSON.parse(fs.readFileSync(path.join(tasksDir, f), 'utf-8'));
      return {
        id: data.id || f.replace('.json', ''),
        title: data.title,
        description: data.description,
        status: data.status,
        phase: data.phase,
        iteration: data.iteration,
        scores: data.scores,
        assignee: data.assignee,
        created_at: data.created_at,
        updated_at: data.updated_at
      };
    });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read tasks' });
  }
});

// --- API: single task detail ---
app.get('/api/tasks/:id', (req, res) => {
  try {
    const taskPath = path.join(PROJECT_ROOT, '.kanban', 'tasks', `${req.params.id}.json`);
    if (!fs.existsSync(taskPath)) {
      return res.status(404).json({ error: 'Task not found' });
    }
    const data = JSON.parse(fs.readFileSync(taskPath, 'utf-8'));
    if (!data.id) data.id = req.params.id;

    // Collect evaluation reports
    const reports = [];
    if (data.scores) {
      for (const [role, info] of Object.entries(data.scores)) {
        if (typeof info === 'object' && info.report) {
          const reportPath = path.join(PROJECT_ROOT, info.report);
          if (fs.existsSync(reportPath)) {
            const reportData = JSON.parse(fs.readFileSync(reportPath, 'utf-8'));
            reports.push({ role, score: info.score, passed: info.passed, report: reportData });
          }
        }
      }
    }

    res.json({ ...data, reports });
  } catch (err) {
    res.status(500).json({ error: 'Failed to read task' });
  }
});

// --- API: list all MD files under docs/ ---
app.get('/api/docs', (req, res) => {
  // Reject trailing slash to avoid ambiguity with /api/docs/*
  if (req.originalUrl.endsWith('/')) {
    return res.status(400).json({ error: 'Document path is required and must not end with a slash' });
  }
  try {
    const docsDir = path.join(PROJECT_ROOT, 'docs');
    if (!fs.existsSync(docsDir)) {
      return res.json([]);
    }
    const files = [];
    function walkDir(dir, base) {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const relPath = base ? `${base}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
          walkDir(path.join(dir, entry.name), relPath);
        } else if (entry.name.endsWith('.md')) {
          const stat = fs.statSync(path.join(dir, entry.name));
          files.push({ name: entry.name, path: relPath, size: stat.size });
        }
      }
    }
    walkDir(docsDir, '');
    res.json(files);
  } catch (err) {
    res.status(500).json({ error: 'Failed to list docs' });
  }
});

// --- API: render MD file to HTML ---
app.get('/api/docs/*', (req, res) => {
  try {
    // Reject empty or trailing-slash paths to prevent EISDIR errors
    const docPath = req.params[0];
    if (!docPath || docPath.endsWith('/')) {
      return res.status(400).json({ error: 'Document path is required and must not end with a slash' });
    }

    const docsDir = path.resolve(PROJECT_ROOT, 'docs');
    const resolvedPath = path.resolve(docsDir, docPath);

    // Path traversal protection: ensure resolved path is within docs directory
    if (resolvedPath !== docsDir && !resolvedPath.startsWith(docsDir + path.sep)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (!fs.existsSync(resolvedPath)) {
      return res.status(404).json({ error: 'Document not found' });
    }
    const raw = fs.readFileSync(resolvedPath, 'utf-8');
    const htmlRaw = marked(raw);
    const html = DOMPurify.sanitize(htmlRaw, { FORBID_TAGS: ['form', 'input', 'button', 'select', 'textarea'] });
    res.json({ path: docPath, html, raw });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ============================================================
// Start server
// ============================================================
app.listen(PORT, () => {
  setupWatchers();
  console.log(`Dashboard running at http://localhost:${PORT}`);
  console.log(`SSE endpoint available at http://localhost:${PORT}/api/events`);
});

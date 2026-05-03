const express = require('express');
const fs = require('fs');
const path = require('path');
const { marked } = require('marked');
const DOMPurify = require('isomorphic-dompurify');

const app = express();
const PORT = process.env.PORT || 3000;
const PROJECT_ROOT = path.resolve(__dirname, '..');

app.use(express.static(__dirname));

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

// --- API: 列出所有任务 ---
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
        id: data.id,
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

// --- API: 单个任务详情 ---
app.get('/api/tasks/:id', (req, res) => {
  try {
    const taskPath = path.join(PROJECT_ROOT, '.kanban', 'tasks', `${req.params.id}.json`);
    if (!fs.existsSync(taskPath)) {
      return res.status(404).json({ error: 'Task not found' });
    }
    const data = JSON.parse(fs.readFileSync(taskPath, 'utf-8'));

    // 收集评估报告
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

// --- API: 列出 docs 目录下所有 MD 文件 ---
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

// --- API: 读取并渲染 MD 文件 ---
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

app.listen(PORT, () => {
  console.log(`Dashboard running at http://localhost:${PORT}`);
});

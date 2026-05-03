# 可视化看板仪表盘实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为看板编排项目增加 Multica 风格的本地 Web 可视化界面，支持看板视图、JSON 配置查看和 Markdown 文档阅读。

**Architecture:** Express 后端提供 6 个 REST API 端点读取本地文件系统（.kanban/、docs/），Vue 3 CDN 前端通过 fetch 调用 API 渲染三大模块（Board、Config、Docs）。所有代码在 `dashboard/` 目录下，零构建步骤。

**Tech Stack:** Node.js 22 + Express, Vue 3 (CDN), marked, highlight.js

---

## 文件结构

| 操作 | 文件路径 | 职责 |
|------|----------|------|
| 创建 | `dashboard/package.json` | 项目依赖声明 |
| 创建 | `dashboard/server.js` | Express 服务器，API 路由 + 静态文件服务 |
| 创建 | `dashboard/index.html` | SPA 入口，Vue 3 CDN 引入，侧边栏 + 主内容区布局 |
| 创建 | `dashboard/css/style.css` | 全局样式，Multica 浅色主题 |
| 创建 | `dashboard/js/utils/api.js` | fetch 封装，统一 API 调用 |
| 创建 | `dashboard/js/app.js` | Vue 应用入口，hash 路由，组件注册 |
| 创建 | `dashboard/js/components/KanbanBoard.js` | 看板视图组件（四列 FSM 布局 + 任务卡片 + 详情面板） |
| 创建 | `dashboard/js/components/ConfigViewer.js` | JSON 配置查看器组件（标签页 + 语法高亮 + 折叠） |
| 创建 | `dashboard/js/components/DocReader.js` | 文档阅读器组件（文件树 + Markdown 渲染） |

---

### Task 1: 项目初始化与 Express 服务器

**Files:**
- Create: `dashboard/package.json`
- Create: `dashboard/server.js`

- [ ] **Step 1: 创建 package.json**

```json
{
  "name": "kanban-dashboard",
  "version": "1.0.0",
  "private": true,
  "description": "Kanban orchestration visualization dashboard",
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "express": "^4.21.0",
    "marked": "^15.0.0",
    "highlight.js": "^11.11.0"
  }
}
```

- [ ] **Step 2: 安装依赖**

Run: `cd dashboard && npm install`
Expected: `node_modules/` 生成，无错误

- [ ] **Step 3: 创建 server.js（基础框架 + 2 个 API）**

```js
const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const PROJECT_ROOT = path.resolve(__dirname, '..');

app.use(express.static(__dirname));

// --- API: 读取 config.json ---
app.get('/api/config', (req, res) => {
  try {
    const configPath = path.join(PROJECT_ROOT, '.kanban', 'config.json');
    const data = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read config.json', detail: err.message });
  }
});

// --- API: 读取 workflow.json ---
app.get('/api/workflow', (req, res) => {
  try {
    const workflowPath = path.join(PROJECT_ROOT, '.kanban', 'workflow.json');
    const data = JSON.parse(fs.readFileSync(workflowPath, 'utf-8'));
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read workflow.json', detail: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Dashboard running at http://localhost:${PORT}`);
});
```

- [ ] **Step 4: 启动服务器并测试 API**

Run: `cd dashboard && node server.js &` 然后 `curl -s http://localhost:3000/api/config | head -5`
Expected: 返回 config.json 内容的 JSON

Run: `curl -s http://localhost:3000/api/workflow | head -5`
Expected: 返回 workflow.json 内容的 JSON

然后停止服务器: `kill %1`

- [ ] **Step 5: 提交**

```bash
git add dashboard/package.json dashboard/package-lock.json dashboard/server.js
git commit -m "feat(dashboard): 初始化项目结构与 Express 服务器基础框架"
```

---

### Task 2: 补全剩余 API 端点（tasks、docs）

**Files:**
- Modify: `dashboard/server.js`

- [ ] **Step 1: 在 server.js 中添加 tasks API 端点**

在现有 `app.listen` 之前添加：

```js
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
    res.status(500).json({ error: 'Failed to read tasks', detail: err.message });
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
    res.status(500).json({ error: 'Failed to read task', detail: err.message });
  }
});
```

- [ ] **Step 2: 在 server.js 中添加 docs API 端点**

```js
// --- API: 列出 docs 目录下所有 MD 文件 ---
app.get('/api/docs', (req, res) => {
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
    res.status(500).json({ error: 'Failed to list docs', detail: err.message });
  }
});

// --- API: 读取并渲染 MD 文件 ---
app.get('/api/docs/*', (req, res) => {
  try {
    const { marked } = require('marked');
    const docPath = path.join(PROJECT_ROOT, 'docs', req.params[0]);
    if (!fs.existsSync(docPath)) {
      return res.status(404).json({ error: 'Document not found' });
    }
    const raw = fs.readFileSync(docPath, 'utf-8');
    const html = marked(raw);
    res.json({ path: req.params[0], html, raw });
  } catch (err) {
    res.status(500).json({ error: 'Failed to read document', detail: err.message });
  }
});
```

注意：docs 列出路由必须放在 `app.get('/api/docs/*', ...)` 之前，Express 按注册顺序匹配。

- [ ] **Step 3: 测试所有 API**

Run: `cd dashboard && node server.js &`

```bash
curl -s http://localhost:3000/api/tasks | python3 -m json.tool | head -20
curl -s http://localhost:3000/api/tasks/TASK-001 | python3 -m json.tool | head -20
curl -s http://localhost:3000/api/docs | python3 -m json.tool | head -20
curl -s http://localhost:3000/api/docs/README.md | python3 -m json.tool | head -10
```

Expected: 每个 API 返回正确的 JSON 数据

停止服务器: `kill %1`

- [ ] **Step 4: 提交**

```bash
git add dashboard/server.js
git commit -m "feat(dashboard): 补全 tasks 和 docs API 端点"
```

---

### Task 3: 全局样式（Multica 浅色主题）

**Files:**
- Create: `dashboard/css/style.css`

- [ ] **Step 1: 创建 CSS 文件**

```css
* { margin: 0; padding: 0; box-sizing: border-box; }

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: #fff;
  color: #333;
  font-size: 14px;
  line-height: 1.5;
}

/* --- 侧边栏 --- */
.sidebar {
  width: 220px;
  height: 100vh;
  background: #f8f9fa;
  border-right: 1px solid #e5e7eb;
  display: flex;
  flex-direction: column;
  position: fixed;
  left: 0;
  top: 0;
}

.sidebar-header {
  padding: 1rem;
  border-bottom: 1px solid #e5e7eb;
}

.sidebar-header h1 {
  font-size: 1rem;
  font-weight: 700;
  color: #333;
}

.sidebar-header small {
  font-size: 0.75rem;
  color: #9ca3af;
}

.sidebar-nav {
  padding: 0.5rem 0;
  flex: 1;
}

.nav-item {
  padding: 0.5rem 1rem;
  color: #666;
  font-size: 0.85rem;
  cursor: pointer;
  display: block;
  text-decoration: none;
  transition: background 0.15s;
}

.nav-item:hover { background: #f0f0f0; }
.nav-item.active { background: #e5e7eb; color: #333; font-weight: 500; }

.sidebar-footer {
  padding: 1rem;
  border-top: 1px solid #e5e7eb;
  font-size: 0.75rem;
  color: #9ca3af;
}

/* --- 主内容区 --- */
.main-content {
  margin-left: 220px;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.top-bar {
  padding: 0.75rem 1.5rem;
  border-bottom: 1px solid #e5e7eb;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.breadcrumb {
  font-size: 0.85rem;
  color: #666;
}

.breadcrumb .current {
  color: #333;
  font-weight: 600;
}

.breadcrumb .sep { color: #ccc; margin: 0 0.3rem; }

.top-actions {
  display: flex;
  gap: 0.5rem;
}

.btn {
  padding: 0.3rem 0.7rem;
  border-radius: 4px;
  font-size: 0.75rem;
  cursor: pointer;
  border: none;
  transition: opacity 0.15s;
}

.btn:hover { opacity: 0.85; }
.btn-default { background: #f3f4f6; color: #666; }
.btn-primary { background: #333; color: #fff; }

.content-area {
  flex: 1;
  padding: 1rem 1.5rem;
  overflow: auto;
}

/* --- 看板列 --- */
.kanban-columns {
  display: flex;
  gap: 0;
  min-height: calc(100vh - 110px);
}

.kanban-column {
  flex: 1;
  padding: 0.75rem;
  border-right: 1px solid #e5e7eb;
  min-width: 0;
}

.kanban-column:last-child { border-right: none; }

.column-header {
  font-size: 0.75rem;
  font-weight: 600;
  margin-bottom: 0.5rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.column-count {
  padding: 0 0.4rem;
  border-radius: 10px;
  font-size: 0.7rem;
}

/* 列颜色 */
.column-plan .column-header { color: #9ca3af; }
.column-plan .column-count { background: #e5e7eb; color: #6b7280; }
.column-execute .column-header { color: #f59e0b; }
.column-execute .column-count { background: #fef3c7; color: #b45309; }
.column-evaluate .column-header { color: #10b981; }
.column-evaluate .column-count { background: #d1fae5; color: #047857; }
.column-archive .column-header { color: #3b82f6; }
.column-archive .column-count { background: #dbeafe; color: #1d4ed8; }

/* --- 任务卡片 --- */
.task-card {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 0.6rem;
  box-shadow: 0 1px 2px rgba(0,0,0,0.05);
  margin-bottom: 0.4rem;
  cursor: pointer;
  transition: box-shadow 0.15s;
}

.task-card:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.1); }

.task-id { font-size: 0.7rem; color: #9ca3af; }
.task-title { font-size: 0.8rem; font-weight: 600; color: #333; margin: 0.15rem 0; }
.task-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 0.4rem;
}

.task-badge {
  font-size: 0.65rem;
  padding: 0.1rem 0.4rem;
  border-radius: 10px;
}

.badge-plan { background: #e5e7eb; color: #6b7280; }
.badge-execute { background: #fef3c7; color: #b45309; }
.badge-evaluate { background: #d1fae5; color: #047857; }
.badge-archive { background: #dbeafe; color: #1d4ed8; }

.task-avatar {
  width: 20px; height: 20px; border-radius: 50%;
  background: #ddd; display: flex; align-items: center;
  justify-content: center; font-size: 0.6rem;
}

/* --- 任务详情面板 --- */
.task-detail-overlay {
  position: fixed; top: 0; right: 0; width: 420px;
  height: 100vh; background: #fff; border-left: 1px solid #e5e7eb;
  box-shadow: -4px 0 12px rgba(0,0,0,0.1); z-index: 100;
  overflow-y: auto; padding: 1.5rem;
}

.task-detail-overlay h2 { font-size: 1.1rem; margin-bottom: 0.5rem; }

.detail-section {
  margin-bottom: 1rem; padding-bottom: 0.75rem;
  border-bottom: 1px solid #f0f0f0;
}

.detail-section h4 {
  font-size: 0.8rem; color: #9ca3af;
  text-transform: uppercase; margin-bottom: 0.5rem;
}

.score-grid {
  display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;
}

.score-card {
  background: #f8f9fa; border-radius: 6px; padding: 0.5rem; text-align: center;
}

.score-card .role { font-size: 0.7rem; color: #9ca3af; }
.score-card .value { font-size: 1.2rem; font-weight: 700; color: #333; }

.close-btn {
  position: absolute; top: 1rem; right: 1rem;
  background: none; border: none; font-size: 1.2rem;
  cursor: pointer; color: #999;
}

.close-btn:hover { color: #333; }

.history-timeline {
  font-size: 0.8rem; color: #666;
}

.history-item {
  padding: 0.3rem 0; border-left: 2px solid #e5e7eb;
  padding-left: 0.75rem; margin-left: 0.25rem;
}

.report-collapsible summary {
  cursor: pointer; font-size: 0.85rem; font-weight: 500;
  padding: 0.3rem 0;
}

.report-content {
  font-size: 0.8rem; color: #666;
  max-height: 200px; overflow-y: auto;
  padding: 0.5rem; background: #f8f9fa; border-radius: 4px;
}

/* --- Config 标签页 --- */
.config-tabs {
  display: flex; gap: 0.5rem; margin-bottom: 1rem; flex-wrap: wrap;
}

.config-tab {
  padding: 0.3rem 0.7rem; border-radius: 4px;
  font-size: 0.75rem; cursor: pointer; border: 1px solid #e5e7eb;
  background: #fff; color: #666; transition: all 0.15s;
}

.config-tab:hover { background: #f3f4f6; }
.config-tab.active { background: #333; color: #fff; border-color: #333; }

.json-viewer {
  background: #1e1e2e; border-radius: 6px;
  padding: 1rem; font-family: 'SF Mono', 'Fira Code', monospace;
  font-size: 0.8rem; line-height: 1.6; overflow-x: auto;
  white-space: pre-wrap; word-break: break-all;
}

.json-key { color: #f38ba8; }
.json-string { color: #a6e3a1; }
.json-number { color: #fab387; }
.json-bool { color: #89b4fa; }
.json-null { color: #6c7086; }
.json-bracket { color: #89b4fa; }
.json-collapsible {
  cursor: pointer; user-select: none;
}
.json-collapsible:hover { background: rgba(255,255,255,0.05); border-radius: 3px; }
.json-collapsed .json-children { display: none; }
.json-toggle { color: #6c7086; font-size: 0.7rem; margin-right: 0.3rem; }

/* --- Docs 文件树 --- */
.docs-layout {
  display: flex; gap: 0; min-height: calc(100vh - 110px);
}

.docs-sidebar {
  width: 240px; border-right: 1px solid #e5e7eb; padding: 0.75rem;
  overflow-y: auto;
}

.docs-sidebar h4 {
  font-size: 0.75rem; color: #9ca3af; margin-bottom: 0.5rem;
}

.doc-item {
  padding: 0.35rem 0.5rem; font-size: 0.8rem; cursor: pointer;
  border-radius: 4px; color: #666; transition: background 0.15s;
  display: block;
}

.doc-item:hover { background: #f0f0f0; }
.doc-item.active { background: #e5e7eb; color: #333; font-weight: 500; }

.docs-content {
  flex: 1; padding: 1rem 1.5rem; overflow-y: auto;
}

/* --- Markdown 渲染 --- */
.markdown-body h1 { font-size: 1.5rem; margin: 1rem 0 0.5rem; border-bottom: 1px solid #e5e7eb; padding-bottom: 0.3rem; }
.markdown-body h2 { font-size: 1.25rem; margin: 0.8rem 0 0.4rem; }
.markdown-body h3 { font-size: 1.1rem; margin: 0.6rem 0 0.3rem; }
.markdown-body p { margin: 0.5rem 0; line-height: 1.7; }
.markdown-body ul, .markdown-body ol { margin: 0.5rem 0; padding-left: 1.5rem; }
.markdown-body li { margin: 0.2rem 0; }
.markdown-body code {
  background: #f3f4f6; padding: 0.15rem 0.3rem; border-radius: 3px;
  font-size: 0.85em; font-family: 'SF Mono', 'Fira Code', monospace;
}
.markdown-body pre {
  background: #1e1e2e; border-radius: 6px; padding: 1rem;
  overflow-x: auto; margin: 0.5rem 0;
}
.markdown-body pre code { background: none; color: #cdd6f4; padding: 0; }
.markdown-body table { border-collapse: collapse; width: 100%; margin: 0.5rem 0; }
.markdown-body th, .markdown-body td {
  border: 1px solid #e5e7eb; padding: 0.4rem 0.75rem; text-align: left;
}
.markdown-body th { background: #f8f9fa; font-weight: 600; }
.markdown-body blockquote {
  border-left: 3px solid #e5e7eb; padding-left: 1rem; color: #666; margin: 0.5rem 0;
}
.markdown-body a { color: #3b82f6; text-decoration: none; }
.markdown-body a:hover { text-decoration: underline; }
.markdown-body img { max-width: 100%; border-radius: 4px; }

/* --- 空状态 --- */
.empty-state {
  text-align: center; padding: 2rem; color: #9ca3af; font-size: 0.85rem;
}

/* --- 加载 --- */
.loading { text-align: center; padding: 2rem; color: #9ca3af; }
```

- [ ] **Step 2: 提交**

```bash
git add dashboard/css/style.css
git commit -m "feat(dashboard): 添加 Multica 风格浅色主题全局样式"
```

---

### Task 4: SPA 入口页面 + API 工具 + Vue 应用

**Files:**
- Create: `dashboard/index.html`
- Create: `dashboard/js/utils/api.js`
- Create: `dashboard/js/app.js`

- [ ] **Step 1: 创建 API 工具模块**

```js
// dashboard/js/utils/api.js
const API_BASE = '/api';

async function fetchJSON(url) {
  const res = await fetch(API_BASE + url);
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

export const api = {
  getConfig: () => fetchJSON('/config'),
  getWorkflow: () => fetchJSON('/workflow'),
  getTasks: () => fetchJSON('/tasks'),
  getTask: (id) => fetchJSON(`/tasks/${id}`),
  getDocs: () => fetchJSON('/docs'),
  getDoc: (docPath) => fetchJSON(`/docs/${docPath}`),
};
```

- [ ] **Step 2: 创建 Vue 应用入口（含路由和侧边栏）**

```js
// dashboard/js/app.js
import { createApp, ref, computed, onMounted } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';
import { api } from './utils/api.js';
import { KanbanBoard } from './components/KanbanBoard.js';
import { ConfigViewer } from './components/ConfigViewer.js';
import { DocReader } from './components/DocReader.js';

const app = createApp({
  setup() {
    const currentRoute = ref(window.location.hash.slice(1) || '/board');
    const stats = ref({ completed: 0, active: 0 });

    const navItems = [
      { path: '/board', label: 'Board', icon: '🏗' },
      { path: '/config', label: 'Config', icon: '⚙' },
      { path: '/docs', label: 'Docs', icon: '📄' },
    ];

    window.addEventListener('hashchange', () => {
      currentRoute.value = window.location.hash.slice(1) || '/board';
    });

    const currentComponent = computed(() => {
      if (currentRoute.value === '/config') return 'config-viewer';
      if (currentRoute.value === '/docs') return 'doc-reader';
      return 'kanban-board';
    });

    const breadcrumbPage = computed(() => {
      const item = navItems.find(n => n.path === currentRoute.value);
      return item ? item.label : 'Board';
    });

    onMounted(async () => {
      try {
        const tasks = await api.getTasks();
        stats.value.completed = tasks.filter(t => t.status === 'archived' || t.phase === 'archive').length;
        stats.value.active = tasks.filter(t => t.status !== 'archived' && t.phase !== 'archive').length;
      } catch (e) { /* ignore */ }
    });

    return { currentRoute, currentComponent, navItems, stats, breadcrumbPage };
  },
  template: `
    <div style="display:flex;">
      <aside class="sidebar">
        <div class="sidebar-header">
          <h1>📋 Kanban Dashboard</h1>
          <small>important_demo</small>
        </div>
        <nav class="sidebar-nav">
          <a v-for="item in navItems" :key="item.path"
             :href="'#' + item.path"
             class="nav-item" :class="{ active: currentRoute === item.path }">
            {{ item.icon }} {{ item.label }}
          </a>
        </nav>
        <div class="sidebar-footer">
          {{ stats.completed }} completed · {{ stats.active }} active
        </div>
      </aside>
      <main class="main-content">
        <div class="top-bar">
          <div class="breadcrumb">
            Dashboard <span class="sep">/</span>
            <span class="current">{{ breadcrumbPage }}</span>
          </div>
        </div>
        <div class="content-area">
          <component :is="currentComponent"></component>
        </div>
      </main>
    </div>
  `
});

app.component('kanban-board', KanbanBoard);
app.component('config-viewer', ConfigViewer);
app.component('doc-reader', DocReader);
app.mount('#app');
```

- [ ] **Step 3: 创建 SPA 入口 HTML**

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Kanban Dashboard</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <div id="app"></div>
  <script type="module" src="js/app.js"></script>
</body>
</html>
```

- [ ] **Step 4: 测试页面加载**

Run: `cd dashboard && node server.js &`

打开浏览器访问 `http://localhost:3000`。预期：侧边栏正常显示，导航可点击，主内容区为空白（组件尚未实现）。检查浏览器控制台无错误（组件加载报错是预期的，因为组件文件尚未创建）。

停止服务器: `kill %1`

- [ ] **Step 5: 提交**

```bash
git add dashboard/index.html dashboard/js/utils/api.js dashboard/js/app.js
git commit -m "feat(dashboard): 添加 SPA 入口页面和 Vue 应用框架"
```

---

### Task 5: KanbanBoard 组件（看板视图）

**Files:**
- Create: `dashboard/js/components/KanbanBoard.js`

- [ ] **Step 1: 创建看板组件**

```js
// dashboard/js/components/KanbanBoard.js
import { ref, onMounted } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';
import { api } from '../utils/api.js';

export const KanbanBoard = {
  setup() {
    const tasks = ref([]);
    const loading = ref(true);
    const selectedTask = ref(null);
    const taskDetail = ref(null);

    const columns = [
      { key: 'plan', label: '⏳ PLAN', cssClass: 'column-plan' },
      { key: 'execute', label: '🔨 EXECUTE', cssClass: 'column-execute' },
      { key: 'evaluate', label: '🔍 EVALUATE', cssClass: 'column-evaluate' },
      { key: 'archive', label: '✅ ARCHIVE', cssClass: 'column-archive' },
    ];

    const getTasksForPhase = (phase) => {
      return tasks.value.filter(t => t.phase === phase);
    };

    const avgScore = (scores) => {
      if (!scores) return null;
      const values = Object.values(scores).map(s => typeof s === 'object' ? s.score : s);
      return (values.reduce((a, b) => a + b, 0) / values.length).toFixed(2);
    };

    const openDetail = async (task) => {
      try {
        taskDetail.value = await api.getTask(task.id);
        selectedTask.value = task.id;
      } catch (e) {
        console.error('Failed to load task detail', e);
      }
    };

    const closeDetail = () => {
      selectedTask.value = null;
      taskDetail.value = null;
    };

    const formatPhase = (phase) => {
      const map = { plan: 'Planning', execute: 'In Progress', evaluate: 'Evaluating', archive: 'Done' };
      return map[phase] || phase;
    };

    onMounted(async () => {
      try {
        tasks.value = await api.getTasks();
      } catch (e) {
        console.error('Failed to load tasks', e);
      } finally {
        loading.value = false;
      }
    });

    return { tasks, loading, columns, selectedTask, taskDetail, getTasksForPhase, avgScore, openDetail, closeDetail, formatPhase };
  },
  template: `
    <div v-if="loading" class="loading">Loading tasks...</div>
    <div v-else class="kanban-columns">
      <div v-for="col in columns" :key="col.key"
           class="kanban-column" :class="col.cssClass">
        <div class="column-header">
          <span>{{ col.label }}</span>
          <span class="column-count">{{ getTasksForPhase(col.key).length }}</span>
        </div>
        <div v-for="task in getTasksForPhase(col.key)" :key="task.id"
             class="task-card" @click="openDetail(task)">
          <div class="task-id">{{ task.id }}</div>
          <div class="task-title">{{ task.title }}</div>
          <div class="task-meta">
            <span class="task-badge" :class="'badge-' + task.phase">
              {{ formatPhase(task.phase) }}
              <template v-if="task.phase === 'archive' && avgScore(task.scores)">
                · {{ avgScore(task.scores) }}
              </template>
            </span>
            <div class="task-avatar">🤖</div>
          </div>
        </div>
        <div v-if="getTasksForPhase(col.key).length === 0" class="empty-state">
          No tasks
        </div>
      </div>

      <!-- 任务详情面板 -->
      <div v-if="taskDetail" class="task-detail-overlay">
        <button class="close-btn" @click="closeDetail">&times;</button>
        <h2>{{ taskDetail.id }} {{ taskDetail.title }}</h2>
        <p style="color:#999; font-size:0.8rem; margin-bottom:1rem;">{{ taskDetail.description }}</p>

        <div class="detail-section">
          <h4>Scores</h4>
          <div class="score-grid">
            <div v-for="(info, role) in taskDetail.scores" :key="role" class="score-card">
              <div class="role">{{ role }}</div>
              <div class="value">{{ typeof info === 'object' ? info.score : info }}</div>
            </div>
          </div>
        </div>

        <div class="detail-section" v-if="taskDetail.history && taskDetail.history.length">
          <h4>History</h4>
          <div class="history-timeline">
            <div v-for="(h, i) in taskDetail.history" :key="i" class="history-item">
              {{ h.phase }} <span v-if="h.iteration">(iter {{ h.iteration }})</span>
              · {{ h.status || h.type }}
            </div>
          </div>
        </div>

        <div class="detail-section" v-if="taskDetail.reports && taskDetail.reports.length">
          <h4>Evaluation Reports</h4>
          <details v-for="r in taskDetail.reports" :key="r.role" class="report-collapsible">
            <summary>{{ r.role }} ({{ r.score }})</summary>
            <div class="report-content">
              <pre>{{ JSON.stringify(r.report, null, 2) }}</pre>
            </div>
          </details>
        </div>
      </div>
    </div>
  `
};
```

- [ ] **Step 2: 启动服务器并在浏览器中测试看板视图**

Run: `cd dashboard && node server.js &`

打开 `http://localhost:3000`，预期：
- 四列看板正确显示（PLAN/EXECUTE/EVALUATE/ARCHIVE）
- ARCHIVE 列有 9 张卡片，EXECUTE 和 EVALUATE 各有卡片
- 点击任务卡片弹出右侧详情面板，显示分数、历史、评估报告
- 关闭按钮可关闭详情面板

停止服务器: `kill %1`

- [ ] **Step 3: 提交**

```bash
git add dashboard/js/components/KanbanBoard.js
git commit -m "feat(dashboard): 实现 KanbanBoard 四列看板组件"
```

---

### Task 6: ConfigViewer 组件（JSON 配置查看器）

**Files:**
- Create: `dashboard/js/components/ConfigViewer.js`

- [ ] **Step 1: 创建配置查看器组件**

```js
// dashboard/js/components/ConfigViewer.js
import { ref, onMounted, computed } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';
import { api } from '../utils/api.js';

function syntaxHighlight(json) {
  if (typeof json !== 'string') {
    json = JSON.stringify(json, null, 2);
  }
  json = json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return json.replace(
    /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
    (match) => {
      let cls = 'json-number';
      if (/^"/.test(match)) {
        if (/:$/.test(match)) {
          cls = 'json-key';
        } else {
          cls = 'json-string';
        }
      } else if (/true|false/.test(match)) {
        cls = 'json-bool';
      } else if (/null/.test(match)) {
        cls = 'json-null';
      }
      return '<span class="' + cls + '">' + match + '</span>';
    }
  );
}

export const ConfigViewer = {
  setup() {
    const config = ref(null);
    const workflow = ref(null);
    const taskFiles = ref([]);
    const selectedTab = ref('config');
    const loading = ref(true);

    const currentData = computed(() => {
      if (selectedTab.value === 'config') return config.value;
      if (selectedTab.value === 'workflow') return workflow.value;
      const task = taskFiles.value.find(t => t.id === selectedTab.value);
      return task ? task.data : null;
    });

    const highlightedJSON = computed(() => {
      return currentData.value ? syntaxHighlight(currentData.value) : '';
    });

    const tabs = computed(() => {
      const base = [
        { key: 'config', label: 'config.json' },
        { key: 'workflow', label: 'workflow.json' },
      ];
      taskFiles.value.forEach(t => {
        base.push({ key: t.id, label: t.id + '.json' });
      });
      return base;
    });

    onMounted(async () => {
      try {
        const [configData, workflowData, tasksData] = await Promise.all([
          api.getConfig(),
          api.getWorkflow(),
          api.getTasks(),
        ]);
        config.value = configData;
        workflow.value = workflowData;

        // 只加载已归档（已完成）的任务 JSON
        const archived = tasksData.filter(t => t.phase === 'archive').slice(0, 5);
        const details = await Promise.all(archived.map(t => api.getTask(t.id)));
        taskFiles.value = details.map(d => ({ id: d.id, data: d }));
      } catch (e) {
        console.error('Failed to load config data', e);
      } finally {
        loading.value = false;
      }
    });

    return { loading, selectedTab, tabs, highlightedJSON };
  },
  template: `
    <div v-if="loading" class="loading">Loading config...</div>
    <div v-else>
      <div class="config-tabs">
        <button v-for="tab in tabs" :key="tab.key"
                class="config-tab" :class="{ active: selectedTab === tab.key }"
                @click="selectedTab = tab.key">
          {{ tab.label }}
        </button>
      </div>
      <div class="json-viewer" v-html="highlightedJSON"></div>
    </div>
  `
};
```

- [ ] **Step 2: 启动服务器并测试配置查看器**

Run: `cd dashboard && node server.js &`

在浏览器中点击侧边栏 "Config"，预期：
- 标签页显示 config.json、workflow.json、各任务 JSON
- 点击标签切换内容，JSON 语法高亮显示（键红色、字符串绿色、数字橙色）
- 深色背景（#1e1e2e）

停止服务器: `kill %1`

- [ ] **Step 3: 提交**

```bash
git add dashboard/js/components/ConfigViewer.js
git commit -m "feat(dashboard): 实现 ConfigViewer JSON 配置查看器组件"
```

---

### Task 7: DocReader 组件（文档阅读器）

**Files:**
- Create: `dashboard/js/components/DocReader.js`

- [ ] **Step 1: 创建文档阅读器组件**

```js
// dashboard/js/components/DocReader.js
import { ref, onMounted } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';
import { api } from '../utils/api.js';

export const DocReader = {
  setup() {
    const docs = ref([]);
    const selectedDoc = ref(null);
    const docContent = ref('');
    const loading = ref(true);
    const docLoading = ref(false);

    const loadDoc = async (doc) => {
      selectedDoc.value = doc.path;
      docLoading.value = true;
      try {
        const result = await api.getDoc(doc.path);
        docContent.value = result.html;
      } catch (e) {
        docContent.value = '<p style="color:red;">Failed to load document</p>';
      } finally {
        docLoading.value = false;
      }
    };

    onMounted(async () => {
      try {
        docs.value = await api.getDocs();
        if (docs.value.length > 0) {
          await loadDoc(docs.value[0]);
        }
      } catch (e) {
        console.error('Failed to load docs list', e);
      } finally {
        loading.value = false;
      }
    });

    return { docs, selectedDoc, docContent, loading, docLoading, loadDoc };
  },
  template: `
    <div v-if="loading" class="loading">Loading docs...</div>
    <div v-else class="docs-layout">
      <div class="docs-sidebar">
        <h4>Documents</h4>
        <a v-for="doc in docs" :key="doc.path"
           class="doc-item" :class="{ active: selectedDoc === doc.path }"
           @click="loadDoc(doc)">
          {{ doc.name }}
        </a>
        <div v-if="docs.length === 0" class="empty-state">No documents</div>
      </div>
      <div class="docs-content">
        <div v-if="docLoading" class="loading">Loading...</div>
        <div v-else class="markdown-body" v-html="docContent"></div>
      </div>
    </div>
  `
};
```

- [ ] **Step 2: 启动服务器并测试文档阅读器**

Run: `cd dashboard && node server.js &`

在浏览器中点击侧边栏 "Docs"，预期：
- 左侧文件树列出 docs/ 下所有 MD 文件（含子目录 research/）
- 点击文件名右侧渲染对应 Markdown 内容
- 标题、表格、代码块正确渲染

停止服务器: `kill %1`

- [ ] **Step 3: 提交**

```bash
git add dashboard/js/components/DocReader.js
git commit -m "feat(dashboard): 实现 DocReader 文档阅读器组件"
```

---

### Task 8: 端到端集成测试

**Files:**
- No new files

- [ ] **Step 1: 启动服务器，完整测试所有功能**

Run: `cd dashboard && node server.js`

在浏览器 `http://localhost:3000` 中逐一测试：

1. **Board 视图**（默认页）：
   - 四列显示正确，各列任务数量准确
   - 点击任务卡片弹出详情面板，分数、历史、报告可查看
   - 关闭按钮正常

2. **Config 视图**：
   - 标签页切换正常（config.json / workflow.json / TASK-*.json）
   - JSON 语法高亮颜色正确

3. **Docs 视图**：
   - 文件树列出所有 MD 文件
   - 点击文件名切换渲染内容
   - Markdown 渲染正常（标题、代码块、表格）

4. **导航**：
   - 侧边栏切换页面正常
   - 浏览器前进/后退正常
   - 底部统计数字正确

- [ ] **Step 2: 最终提交**

```bash
git add -A dashboard/
git commit -m "feat(dashboard): 完成可视化看板仪表盘全部功能"
```

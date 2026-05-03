# 可视化看板仪表盘设计

**日期：** 2026-05-03
**状态：** 已确认
**范围：** 为看板编排项目增加本地 Web 可视化界面

## 目标

提供本地 Web 界面，用于查看看板任务状态、JSON 配置文件和 Markdown 文档。UI 同时作为开发者管理工具和演示展示页面，参考 Multica 的简洁看板风格。

## 架构

```
dashboard/
├── server.js              ← Express 服务器（API + 静态文件）
├── package.json           ← 依赖：express, marked, highlight.js
├── index.html             ← SPA 入口（Vue 3 CDN，无需构建）
├── css/
│   └── style.css          ← 全局样式（Multica 浅色主题）
└── js/
    ├── app.js             ← Vue 应用入口 + hash 路由
    ├── components/
    │   ├── KanbanBoard.js  ← 看板视图（四列 FSM 布局）
    │   ├── ConfigViewer.js ← JSON 配置查看器（标签页切换）
    │   └── DocReader.js    ← Markdown 文档阅读器
    └── utils/
        └── api.js          ← API 请求封装
```

**数据流：** 本地文件系统（.kanban/、docs/）→ Express REST API → Vue 3 前端（fetch → 组件渲染）。

## 技术栈

- **后端：** Node.js Express — 提供静态文件服务和 REST API
- **前端：** Vue 3 CDN 引入（无构建工具、无打包器）
- **Markdown 渲染：** marked + highlight.js 实现代码块语法高亮
- **JSON 展示：** 自定义语法高亮查看器，支持折叠/展开

选型理由：项目已有 Node.js 环境，Vue 3 CDN 模式无需任何构建配置，保持仪表盘完全自包含。

## UI 设计

### 整体布局

参考 Multica 的双栏布局：

- **侧边栏**（220px，浅灰 #f8f9fa）：项目名称、导航链接（Overview、Board、Config、Docs）、底部完成统计
- **主内容区**（白色）：顶部面包屑导航 + 操作按钮，内容区根据路由切换

### 三大模块

**1. Board（看板仪表盘）**

四列布局，对应 FSM 工作流的四个阶段：

| 列 | 颜色 | FSM 阶段 | 展示内容 |
|----|------|----------|----------|
| PLAN | 灰色 (#9ca3af) | `plan` | 等待执行的任务 |
| EXECUTE | 橙色 (#f59e0b) | `execute` | 正在执行的任务 |
| EVALUATE | 绿色 (#10b981) | `evaluate` | 评估中的任务 |
| ARCHIVE | 蓝色 (#3b82f6) | `archive` | 已完成的任务 |

每张任务卡片显示：任务 ID（如 TASK-010）、标题、状态标签（彩色药丸）、Agent 头像（机器人图标）。已完成任务的卡片还会显示最终得分。点击卡片展开详情面板，展示评估报告、迭代历史和评分。

顶部栏包含面包屑导航（Dashboard / Board）和操作按钮（Filter、+ New Task）。

**2. Config（JSON 配置查看器）**

标签页切换不同配置文件：
- `config.json` — 项目配置
- `workflow.json` — FSM 工作流定义
- 各任务 JSON 文件（如 TASK-001.json、TASK-002.json）

每个文件使用语法高亮展示（颜色区分键/值），支持嵌套对象的折叠/展开。深色代码编辑器背景（#1e1e2e），Catppuccin 风格配色。

**3. Docs（文档阅读器）**

左侧面板：文件树，列出 `docs/` 下所有 Markdown 文件。右侧面板：渲染后的 Markdown 内容，包含样式化的标题、表格、代码块和链接。

## API 端点

| 端点 | 用途 |
|------|------|
| `GET /api/config` | 读取 `.kanban/config.json` |
| `GET /api/workflow` | 读取 `.kanban/workflow.json` |
| `GET /api/tasks` | 列出所有任务 + 状态汇总 |
| `GET /api/tasks/:id` | 单个任务详情 + 评估报告 |
| `GET /api/docs` | 列出 `docs/` 下所有 Markdown 文件 |
| `GET /api/docs/:path` | 读取并渲染 Markdown 文件为 HTML |

所有端点从项目根目录的本地文件系统读取。无数据库、无状态持久化 — 仪表盘是纯只读查看器。

## 设计原则

- **只读：** 仪表盘只查看数据，不修改 `.kanban/` 状态
- **零构建：** Vue 3 CDN 引入，无需 npm build、无需 webpack
- **自包含：** 所有前端代码在 `dashboard/` 下，通过 `node dashboard/server.js` 启动
- **浅色主题：** 白色背景、浅灰侧边栏，匹配 Multica 视觉风格
- **卡片式布局：** 任务卡片清晰的视觉层级（ID → 标题 → 状态 → 头像）

## 不包含

- 游戏展示/画廊（用户明确排除）
- 写入操作（创建/编辑任务、修改配置）
- 用户认证或多用户支持
- 实时更新（页面刷新即可）
- 生产环境部署（仅本地开发使用）

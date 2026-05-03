# 需求分析: 迁移Dashboard到.kanban生态并实现实时数据同步

## 当前架构分析

### 现有 Dashboard 结构 (dashboard/)

```
dashboard/
  server.js          — Express 服务器，提供 REST API 和静态文件服务
  package.json       — 依赖: express, marked, isomorphic-dompurify, highlight.js
  index.html         — 单页入口，挂载 Vue 3 app
  css/style.css      — 完整 CSS（含暗色主题、响应式布局）
  js/
    app.js                           — Vue 3 应用入口，路由+主题+侧边栏
    utils/api.js                     — REST API 封装 (fetchJSON)
    components/KanbanBoard.js        — 看板主组件（四列布局、搜索过滤、任务详情面板）
    components/ConfigViewer.js       — JSON 配置查看器（可折叠树形展示）
    components/DocReader.js          — Markdown 文档阅读器（文件树+渲染）
    composables/useTaskDetail.js     — 任务详情状态管理
    composables/useReportViewer.js   — 评估报告展开/折叠逻辑
    composables/useSearchFilter.js   — 搜索与阶段过滤（URL hash 同步）
  tests/api.test.js   — API 测试（原生 http 模块，无框架）
```

### 现有 API 端点

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/config` | GET | 读取 .kanban/config.json |
| `/api/workflow` | GET | 读取 .kanban/workflow.json |
| `/api/tasks` | GET | 列出所有任务（tasks/*.json 汇总） |
| `/api/tasks/:id` | GET | 单个任务详情（含评估报告） |
| `/api/docs` | GET | 列出 docs/ 下所有 MD 文件 |
| `/api/docs/*` | GET | 渲染指定 MD 文件为 HTML |

### 关键路径常量

server.js 中: `PROJECT_ROOT = path.resolve(__dirname, '..')`
迁移后 `__dirname` 变为 `.kanban/dashboard/`，`..` 仍然指向项目根目录，路径语义不变。

### 现有 Kanban 基础设施

- `.claude/skills/kanban/lib/kanban.sh` 中的 `kanban_init_env()` 自动 source `lib/*.sh`
- `kanban_init_env()` 在加载时跳过自身 (kanban.sh)，遍历加载其他所有 `.sh` 文件
- SKILL.md 定义了完整的命令路由表
- `.kanban/config.json` 中 `output_dir` 为 `games`（本任务不适用）

## 功能需求

### FR-001: 文件迁移 — dashboard/ 迁移到 .kanban/dashboard/

将 `dashboard/` 目录整体复制到 `.kanban/dashboard/`，保持内部目录结构不变。迁移后:
- `server.js` 中的 `PROJECT_ROOT` 语义不变（`path.resolve(__dirname, '..')` 仍指向项目根目录）
- `express.static(__dirname)` 自动服务 `.kanban/dashboard/` 下的静态文件
- 所有 `require()` 路径不变（node_modules 在同目录）
- 所有 ES module import 路径不变（相对路径保持一致）

### FR-002: SSE 实时数据同步 — 服务端

在 server.js 中新增 SSE (Server-Sent Events) 端点:

- **`GET /api/events`** — SSE 端点，建立长连接
  - 响应头: `Content-Type: text/event-stream`, `Cache-Control: no-cache`, `Connection: keep-alive`
  - 心跳机制: 每 30 秒发送 `:heartbeat` 注释行保持连接
  - 事件类型: `tasks-update`, `config-update`, `workflow-update`
  - 使用 `fs.watch` 监听 `.kanban/tasks/`, `.kanban/config.json`, `.kanban/workflow.json` 的变更
  - 防抖策略: 300ms debounce，避免短时间内多次广播
  - 客户端断开时自动清理 watcher 和连接

### FR-003: SSE 实时数据同步 — 客户端

新增 `js/composables/useRealtime.js` composable:

- 使用浏览器原生 `EventSource` API 连接 `/api/events`
- 单例模式: 全局共享一个 EventSource 连接
- 响应式状态: `ref` 包装连接状态 (connected/connecting/disconnected)
- 自动重连: 利用 EventSource 内置的重连机制
- 提供事件回调注册: `onTasksUpdate()`, `onConfigUpdate()`, `onWorkflowUpdate()`
- 组件卸载时不关闭连接（单例生命周期由 app 管理）

### FR-004: 前端组件接入实时更新

修改现有组件，接入 useRealtime composable:

- **KanbanBoard.js**: 监听 `tasks-update` 事件，自动刷新任务列表（无需手动刷新页面）
- **ConfigViewer.js**: 监听 `config-update` 和 `workflow-update` 事件，自动刷新配置数据
- **useTaskDetail.js**: 监听 `tasks-update` 事件，如果当前查看的任务有更新则自动刷新详情

### FR-005: 连接状态 UI 指示器

在 app.js 的 top-bar 中添加实时连接状态指示器:

- 显示连接状态: 绿色圆点(connected)、黄色闪烁(connecting)、红色(disconnected)
- 点击可手动重连
- 使用 CSS 动画实现状态变化过渡效果

### FR-006: /kanban dashboard 命令

新增 shell 脚本 `.claude/skills/kanban/lib/dashboard.sh`:

- `kanban_dashboard` 函数，支持子命令:
  - `start` — 启动 dashboard 服务器（后台运行），记录 PID
  - `stop` — 停止 dashboard 服务器
  - `status` — 查看运行状态（检查 PID 文件和进程）
  - `restart` — stop + start
  - 无参数时默认 `start`
- PID 文件存储在 `.kanban/dashboard/.dashboard.pid`
- 日志输出到 `.kanban/dashboard/.dashboard.log`
- 端口可通过环境变量 `PORT` 或默认 3000
- 检测端口冲突并提示

### FR-007: SKILL.md 命令路由更新

在 SKILL.md 的命令路由表中添加:

```
/kanban dashboard [start|stop|status|restart]   # 管理 Dashboard 服务
```

### FR-008: 测试更新

- 迁移 `tests/api.test.js`，修正 server 启动路径（从 `tests/` 到 `server.js` 的相对路径）
- 新增 SSE 端点测试: 验证 `/api/events` 返回正确的 SSE 格式
- 验证所有现有测试在迁移后路径下仍可通过

### FR-009: 清理旧目录

迁移完成并验证后，删除项目根目录下的 `dashboard/` 目录。

## 非功能需求

### NFR-001: 零功能回退

迁移后所有现有功能必须保持完全一致:
- 所有 6 个 REST API 端点正常工作
- 看板四列视图正常渲染
- 搜索和过滤功能正常
- 任务详情面板正常
- 配置查看器正常
- 文档阅读器正常
- 暗色/亮色主题切换正常
- 响应式布局正常

### NFR-002: SSE 连接可靠性

- 服务端必须正确处理客户端断开（清理资源）
- EventSource 内置重连无需额外逻辑，但需验证重连后数据一致性
- 服务端进程独立于 kanban FSM，不阻塞工作流

### NFR-003: 性能要求

- `fs.watch` 防抖 300ms，避免频繁广播
- SSE 心跳 30 秒间隔
- 静态文件通过 Express static middleware 高效服务

### NFR-004: 安全性

- 现有安全措施保持不变（DOMPurify、路径遍历防护）
- SSE 端点为只读，不接受客户端输入
- PID 文件权限正常

## 技术约束

### 目标目录路径

- 所有代码放在 `.kanban/dashboard/` 目录下
- 这不是 `games/` 项目，不适用 `output_dir: games` 约定
- 这是一次基础设施迁移任务

### 目录结构标准

```
.kanban/
  dashboard/
    server.js
    package.json
    package-lock.json
    index.html
    css/
      style.css
    js/
      app.js
      utils/api.js
      components/
        KanbanBoard.js
        ConfigViewer.js
        DocReader.js
      composables/
        useTaskDetail.js
        useReportViewer.js
        useSearchFilter.js
        useRealtime.js          ← 新增
    tests/
      api.test.js
      sse.test.js               ← 新增
    node_modules/               ← npm install 后生成
```

### Shell 脚本位置

```
.claude/skills/kanban/lib/dashboard.sh   ← 新增，由 kanban_init_env 自动加载
```

### 技术决策

#### SSE vs WebSocket vs Polling

选择 **SSE (Server-Sent Events)** 的理由:
- Dashboard 数据流是单向的（服务端 -> 客户端），SSE 原生支持
- SSE 基于标准 HTTP，无需额外协议升级，Express 原生支持
- 浏览器原生 `EventSource` API，无需第三方库
- 自动重连、事件类型分发均为内置能力
- WebSocket 适用于双向通信场景，此处为过度设计
- Polling 延迟高、资源浪费，不采用

#### 路径变更策略

`PROJECT_ROOT = path.resolve(__dirname, '..')` 的行为分析:
- 迁移前: `__dirname` = `<project>/dashboard`，`..` = `<project>` (正确)
- 迁移后: `__dirname` = `<project>/.kanban/dashboard`，`..` = `<project>/.kanban` (错误)

因此 **必须修正 PROJECT_ROOT** 为 `path.resolve(__dirname, '../..')` 以指向项目根目录。

同时 `express.static(__dirname)` 不受影响，因为静态文件始终在 dashboard 自身目录内。

#### 防抖策略

使用简单的内存定时器实现 300ms 防抖:
- `fs.watch` 触发时重置定时器
- 定时器到期时读取文件最新状态并广播
- 不引入外部依赖 (如 lodash.debounce)

## 验收标准

### AC-001: 文件迁移完整性

- `.kanban/dashboard/` 包含所有原 `dashboard/` 文件（除 node_modules）
- `cd .kanban/dashboard && npm install` 成功
- `cd .kanban/dashboard && node server.js` 启动无错误
- 浏览器访问 `http://localhost:3000` 看板页面正常加载

### AC-002: API 端点功能不变

- 所有 6 个现有 API 端点返回正确数据
- 现有测试 `node tests/api.test.js` 全部通过

### AC-003: SSE 实时同步工作

- 打开 Dashboard 后，通过 `/kanban` 命令修改任务状态
- Dashboard 页面自动更新，无需手动刷新
- 连接状态指示器正确显示当前状态

### AC-004: /kanban dashboard 命令可用

- `/kanban dashboard start` 启动服务并返回 URL
- `/kanban dashboard status` 显示运行状态
- `/kanban dashboard stop` 正确停止服务
- `/kanban dashboard restart` 重启服务

### AC-005: 旧目录已清理

- 项目根目录下 `dashboard/` 目录已删除
- `.kanban/dashboard/` 完全替代旧目录

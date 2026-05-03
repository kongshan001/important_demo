# 需求分析: 迭代优化Dashboard可视化界面 (Iteration 2 -- 安全与质量修复)

## 背景

Iteration 1 实现了全部 6 项功能需求（结构化评估报告、暗色/亮色主题、JSON 折叠、搜索筛选、文件树、响应式布局）。四个评估角色中有三个未通过（code_reviewer、qa、designer），主要原因集中在两个 CRITICAL 安全漏洞和若干代码质量问题。

本次迭代为 **hot iteration**，仅修复 iteration 1 评估发现的关键问题，不新增功能。

## 功能需求（均为修复项）

### FR-001: 修复 XSS 漏洞 (CRITICAL)
- 当前问题: DocReader 组件通过 `v-html="docContent"` 渲染服务端返回的 HTML。服务端使用 `marked()` 渲染 markdown，未配置任何净化选项，导致恶意 HTML/script 标签直接注入浏览器。
- 修复方案:
  - 在 server.js 中安装并引入 DOMPurify（服务端可用 `isomorphic-dompurify`），在 `marked()` 输出后用 DOMPurify 净化 HTML。
  - 或在 marked 配置中启用安全选项 + 在前端用 DOMPurify 净化服务端返回的 HTML。
  - **推荐方案**: 在 server.js 中添加 DOMPurify 净化步骤，这样前端无需修改。使用 `isomorphic-dompurify` 包（无浏览器依赖）。
  - 备选: 配置 marked 的 `breaks: true` 等选项 + 使用 DOMPurify 前端净化（需要引入 DOMPurify CDN）。
- 影响文件: `dashboard/server.js`、`dashboard/package.json`

### FR-002: 修复路径遍历漏洞 (CRITICAL)
- 当前问题: `/api/docs/*` 路由中 `req.params[0]` 直接拼接到 `path.join(PROJECT_ROOT, 'docs', ...)` 中，未验证解析后的绝对路径是否仍在 `docs/` 目录内。攻击者可通过 `../../../etc/passwd` 等路径访问服务器任意文件。
- 修复方案:
  - 使用 `path.resolve()` 获取请求文件的绝对路径。
  - 使用 `path.resolve(PROJECT_ROOT, 'docs')` 获取 docs 目录的绝对路径。
  - 验证 `resolvedPath.startsWith(docsDir + path.sep)` 或 `resolvedPath === docsDir || resolvedPath.startsWith(docsDir + path.sep)`。
  - 如果验证失败返回 403 Forbidden。
- 影响文件: `dashboard/server.js`

### FR-003: 修复 v-click-outside 未注册问题
- 当前问题: KanbanBoard.js 模板中 `v-click-outside="closeFilterMenu"` 引用了一个从未注册的 Vue 自定义指令，导致筛选下拉菜单的关闭机制完全失效。
- 修复方案:
  - 方案 A: 在 app.js 中通过 `app.directive('click-outside', {...})` 注册一个简单的 click-outside 指令。
  - 方案 B: 移除模板中的 `v-click-outside` 引用，保留现有 `@click="closeFilterMenu"` 在 `kanban-columns` 上的实现作为唯一关闭机制。
  - **推荐方案 B**: 移除死代码，避免引入额外复杂度。当前的 `@click="closeFilterMenu"` 在 kanban-columns 上已实现点击外部关闭的效果。
- 影响文件: `dashboard/js/components/KanbanBoard.js`

### FR-004: 拆分 KanbanBoard.js 为 composable 函数
- 当前问题: KanbanBoard.js 包含 372 行代码，在单个 `setup()` 函数中混合了 6 个职责：数据加载、搜索/筛选逻辑、URL 同步、报告查看器状态管理、任务详情面板管理、评估报告结构化解析。
- 修复方案: 提取三个 composable 函数到 `dashboard/js/composables/` 目录：
  - `useSearchFilter.js`: 搜索查询、阶段筛选、URL 同步逻辑（约 50 行）
  - `useReportViewer.js`: 报告展开/折叠、迭代切换、维度解析逻辑（约 70 行）
  - `useTaskDetail.js`: 任务详情面板的打开/关闭、API 调用逻辑（约 20 行）
  - KanbanBoard.js 主文件仅保留组件定义、模板和组合调用（约 180 行）
- 影响文件:
  - 新建: `dashboard/js/composables/useSearchFilter.js`
  - 新建: `dashboard/js/composables/useReportViewer.js`
  - 新建: `dashboard/js/composables/useTaskDetail.js`
  - 修改: `dashboard/js/components/KanbanBoard.js`

### FR-005: JSON 查看器颜色改为 CSS 自定义属性
- 当前问题: style.css 中 `.json-key`、`.json-string`、`.json-number`、`.json-bool`、`.json-null`、`.json-bracket` 等类使用硬编码的 Catppuccin 颜色值（如 `#f38ba8`、`#a6e3a1`），未通过 CSS 自定义属性集成到主题系统。
- 修复方案:
  - 在 `:root` 中定义 JSON 查看器颜色变量，在 `[data-theme='dark']` 中提供暗色版本。
  - 所有 `.json-*` 颜色类改为引用 CSS 自定义属性。
- 影响文件: `dashboard/css/style.css`

### FR-006: 清理遗留 CSS 死代码
- 当前问题: style.css 中存在旧版 `.doc-item`（3 个规则）、`.report-collapsible`、`.report-content` 等不再被任何组件模板引用的 CSS 规则。
- 修复方案:
  - 移除 `.doc-item`、`.doc-item:hover`、`.doc-item.active` 规则（已被 `.tree-file-item` 系列替代）。
  - 移除 `.report-collapsible summary` 和 `.report-content` 规则（已被 `.eval-report-card` 系列替代）。
  - 搜索确认无其他模板引用后再删除。
- 影响文件: `dashboard/css/style.css`

## 非功能需求

### NFR-001: 安全依赖最小化
- DOMPurify 是唯一允许新增的 npm 依赖
- 不引入其他新的 npm 包或 CDN 库

### NFR-002: 不改变现有功能行为
- 所有修复不得破坏 iteration 1 已实现的 6 项功能
- 安全修复只改变内部实现，不改变用户可见行为
- composable 拆分是纯重构，功能完全等价

### NFR-003: 代码质量提升
- KanbanBoard.js 拆分后主文件不超过 200 行
- 每个 composable 函数不超过 80 行
- CSS 死代码清理后文件行数应减少

## 技术约束

- 目标目录路径: `dashboard/`（修改现有文件）
- 目录结构标准:
  ```
  dashboard/
  ├── server.js                  # 修复安全问题
  ├── package.json               # 新增 DOMPurify 依赖
  ├── css/
  │   └── style.css              # CSS 变量化 + 死代码清理
  └── js/
      ├── app.js                 # 不修改
      ├── components/
      │   ├── KanbanBoard.js     # 拆分为 composable + 移除 v-click-outside
      │   ├── ConfigViewer.js    # 不修改
      │   └── DocReader.js       # 不修改
      ├── composables/           # 新建目录
      │   ├── useSearchFilter.js
      │   ├── useReportViewer.js
      │   └── useTaskDetail.js
      └── utils/
          └── api.js             # 不修改
  ```
- 保持 Vue 3 CDN 模式（ESM browser import）
- server.js 中 `require('marked')` 移到文件顶层
- 新增 npm 依赖仅限 `isomorphic-dompurify`

## 优先级排序

| 优先级 | 功能 | 理由 |
|--------|------|------|
| P0 | FR-001 XSS 漏洞修复 | 安全漏洞，可被直接利用 |
| P0 | FR-002 路径遍历修复 | 安全漏洞，可被直接利用 |
| P1 | FR-003 v-click-outside 修复 | 功能缺陷，影响用户体验 |
| P2 | FR-005 JSON 颜色 CSS 变量化 | 代码质量，主题一致性 |
| P2 | FR-006 CSS 死代码清理 | 代码质量，减少维护负担 |
| P3 | FR-004 KanbanBoard 拆分 | 可维护性，为后续迭代打基础 |

## 验收标准

- AC-001: 服务端返回的 markdown HTML 经过 DOMPurify 净化，包含 `<script>` 标签的 markdown 不会在浏览器中执行
- AC-002: `/api/docs/../../../etc/passwd` 请求返回 403 而非文件内容
- AC-003: KanbanBoard 模板中不再引用未注册的 `v-click-outside` 指令
- AC-004: KanbanBoard.js 主文件不超过 200 行，搜索/筛选/报告/详情逻辑分别位于独立 composable 文件
- AC-005: JSON 查看器颜色通过 CSS 自定义属性定义，在暗色/亮色主题间正确切换
- AC-006: style.css 中不再包含 `.doc-item`、`.report-collapsible`、`.report-content` 等死代码规则
- AC-007: 所有 iteration 1 实现的功能（看板、主题切换、JSON 折叠、搜索筛选、文件树、响应式）正常工作无回归

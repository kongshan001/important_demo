# 需求分析: 编写贪食蛇 -- Iteration 2 (改进轮)

## 背景

Iteration 1 已完成基础游戏功能，代码可运行。经四角色评审后暴露以下核心缺陷：

- **QA (3.25/10)**: 完全没有测试基础设施和自动化测试。
- **Designer (7.5/10)**: game.js 全局作用域无封装，渲染颜色硬编码，关注点未分离。
- **PM (8.1/10)**: 移动端用户无法启动/暂停/重启游戏（仅支持空格键），画布无响应式缩放。
- **Code Reviewer (8.25/10)**: 架构需模块化。

本轮聚焦于以上四个维度的改进。

---

## 功能需求

### 新增需求

- FR-010: Overlay 触摸/点击交互 -- overlay 层（等待开始、暂停、游戏结束）支持 click 和 touch 事件，移动端用户可通过点击/触摸 overlay 进入游戏、暂停/恢复、重新开始。
- FR-011: 响应式画布缩放 -- 画布在小屏幕上自动缩放以适配视口宽度，保持网格不变形。逻辑坐标保持 COLS x ROWS 不变，仅通过 CSS transform 或容器约束改变显示大小。
- FR-012: 统一颜色配置 -- 所有 JS 渲染使用的颜色（背景、网格线、蛇头、蛇身、食物、眼睛）提取为命名常量对象 THEME，集中管理，便于后续换肤。

### 保留需求 (Iteration 1 已实现，本轮需确保不被破坏)

- FR-001 ~ FR-009: 见 Iteration 1 requirements.md，全部保留。

---

## 非功能需求

### 新增 / 强化

- NFR-006: 模块化架构 -- 将 game.js 重构为 ES Module 架构，使用 class 或独立模块文件分离以下关注点：
  - 游戏配置与常量 (config)
  - 游戏状态机 (state)
  - 蛇逻辑 (snake)
  - 食物逻辑 (food)
  - 渲染器 (renderer)
  - 输入处理 (input)
  - 主循环与启动 (main)
  - 各模块之间通过明确的 import/export 接口通信。
- NFR-007: 自动化测试 -- 引入 Vitest 测试框架，为核心纯逻辑模块编写单元测试：
  - 蛇移动逻辑（方向切换、碰撞检测、增长）
  - 食物生成逻辑（不与蛇身重叠）
  - 状态机转换（WAITING -> PLAYING -> PAUSED -> GAME_OVER）
  - 计分与等级系统
  - 测试文件放在 snake/tests/ 目录下。
  - 运行 `npx vitest` 可执行全部测试。
- NFR-008: 项目初始化 -- 添加 package.json（含 vitest 依赖和 scripts），使开发者可通过 `npm install && npx vitest` 一键安装依赖并运行测试。

### 保留需求

- NFR-001 ~ NFR-005: 见 Iteration 1 requirements.md，全部保留。注意 NFR-001（浏览器直接打开）仍然有效 -- ES Module 通过 `<script type="module">` 加载，无需构建步骤。

---

## 技术约束

- 测试框架: Vitest (与 ES Module 原生兼容)
- 模块系统: ES Module (`import` / `export`)，不使用 CommonJS
- 构建要求: 无需构建步骤。`index.html` 使用 `<script type="module" src="js/main.js">` 加载入口。Vitest 通过自身配置处理模块解析。
- 文件结构: 源码拆分为 `snake/js/` 目录下多个模块文件；测试放在 `snake/tests/` 目录
- 向后兼容: 所有 Iteration 1 功能必须正常工作（蛇移动、碰撞、计分、等级、暂停、方向键/WASD、虚拟方向键、localStorage 高分）

---

## 验收标准

### Iteration 2 新增

- AC-010: 点击/触摸 overlay 可触发与空格键相同的状态转换（开始/暂停/恢复/重启）。
- AC-011: 在 375px 宽度视口下画布完整显示且不溢出屏幕，网格不变形。
- AC-012: 所有 JS 渲染颜色通过 THEME 常量对象引用，无硬编码色值散落在渲染函数中。
- AC-013: game.js 拆分为至少 5 个独立模块文件（config, snake, food, renderer, state）位于 `snake/js/` 目录。
- AC-014: `npx vitest` 可成功运行，至少覆盖蛇移动、碰撞检测、食物生成、状态转换的单元测试用例，全部通过。
- AC-015: `npm install` 成功安装 vitest 依赖。
- AC-016: 浏览器直接打开 `snake/index.html` 游戏功能与 Iteration 1 完全一致（回归测试）。

### Iteration 1 保留

- AC-001 ~ AC-009: 见 Iteration 1 requirements.md，全部保留。

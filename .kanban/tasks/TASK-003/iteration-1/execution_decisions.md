# 执行决策: 编写2048数字合并游戏

## 技术决策与原因

### D-001: DOM + CSS Grid 渲染方案 (非 Canvas)

**决策**: 使用 DOM 元素渲染方块, CSS Grid 布局网格, 而非 Canvas 绘制。

**原因**:
- 2048 最多只有 16 个方块, DOM 完全胜任性能需求
- CSS transition 天然支持平滑移动/缩放动画, 实现成本低
- CSS Grid 比 Canvas 手动绘制网格更简洁直观
- 便于实现响应式布局 (媒体查询 vs Canvas 重绘)
- 与需求文档 FR-001 一致

### D-002: moveGrid 统一化处理算法

**决策**: 将四个方向的移动统一为"左方向处理", 通过 extractLine (按方向提取) 和 writeLine (按方向写回) 实现方向转换。

**原因**:
- 合并逻辑只需实现一次 (向左合并), 减少代码重复和 bug 风险
- RIGHT = 反转行 + LEFT + 反转回写
- DOWN = 提取列 (底到顶) + LEFT + 底到顶写回
- 消除了四套方向逻辑不一致的可能性

### D-003: 方块使用绝对定位 (position: absolute) 而非 grid-area

**决策**: 方块元素使用 `position: absolute` + `top/left` 像素定位, 而非 `grid-row/grid-column` 或 `transform: translate()`。

**原因**:
- 绝对定位的方块可以脱离 Grid flow, 不影响背景 cell 的布局
- `top`/`left` 属性支持 CSS transition, 可以实现平滑移动动画
- `grid-row`/`grid-column` 的变化不会被 CSS transition 动画化 (浏览器直接跳转)
- `transform: translate()` 方案需要更复杂的偏移量计算

**代价**: renderer.js 中需要硬编码 cell 尺寸常量, 需与 CSS 变量同步。

### D-004: 事件驱动架构 (非 requestAnimationFrame)

**决策**: 游戏循环不使用 requestAnimationFrame, 而是纯事件驱动 -- 每次输入触发一次完整的状态计算和渲染。

**原因**:
- 2048 是回合制游戏, 不需要持续渲染帧
- 事件驱动减少 CPU/GPU 空闲消耗
- 动画期间通过 `inputLocked` 标志和 setTimeout 防止连续输入导致状态不一致
- 与贪食蛇的 rAF 架构不同, 但更符合 2048 的游戏特性

### D-005: 纯函数核心逻辑, 可测试设计

**决策**: grid.js 和 tile.js 中的所有函数为纯函数, 不依赖任何 DOM 或外部状态。state.js 通过可变对象管理状态但仍易于测试。

**原因**:
- 纯函数天然易于单元测试, 无需 mock
- grid 逻辑 (移动/合并/检测) 是游戏核心, 必须可靠
- 测试覆盖率目标 80%+, 纯函数设计让测试编写简单
- 与需求 NFR-007 (纯函数设计, 不依赖 DOM) 一致

### D-006: 测试环境 mock 策略

**决策**: 使用 `tests/setup.js` 在全局注入 localStorage 和 document mock, 而非使用 `vitest --environment jsdom`。

**原因**:
- 项目要求零外部运行依赖, jsdom 虽是 devDep 但引入完整的 DOM 模拟过重
- 2048 的逻辑层 (grid, state) 不依赖 DOM, 只有 renderer 依赖, 而 renderer 测试通过 mock container 即可
- 自定义 mock 更轻量, 启动更快, 更精确控制
- input.js 需要 document.addEventListener, 轻量 mock 足够

### D-007: 单步撤销 (不支持多步)

**决策**: previousState 只保存一步历史, 撤销后 previousState 设为 null。

**原因**: 需求 FR-009 明确要求"仅保留最近一步的撤销历史 (不支持多步撤销)"

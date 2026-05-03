# 执行决策: TASK-001 编写贪食蛇 (Iteration 3)

## 技术决策

### D-001: Renderer 测试使用手动 mock canvas 而非 jsdom
**背景**: QA 报告要求添加 renderer.js 测试。renderer.js 依赖 canvas 2D context, 需要 DOM 环境。

**选项**:
1. 使用 vitest 的 jsdom 环境配合 canvas polyfill
2. 手动创建 mock canvas context 对象

**决策**: 选项 2 -- 手动 mock

**原因**:
- vitest.config.js 当前配置 environment: 'node', 改为 jsdom 需要修改配置文件
- jsdom 不原生支持 canvas, 需要额外安装 canvas polyfill (系统依赖重)
- 手动 mock 更精确: 可以验证每个 draw call 的参数和顺序
- Mock 对象记录所有调用历史, 可以验证调用顺序和参数
- 不引入额外依赖, 测试运行更稳定

### D-002: 集成测试不模拟 DOM 事件
**背景**: QA 报告要求添加完整游戏流程集成测试。

**选项**:
1. 使用 jsdom + fireEvent 模拟键盘/触摸事件
2. 直接调用纯逻辑函数模拟游戏流程

**决策**: 选项 2 -- 纯逻辑模拟

**原因**:
- input.js 和 main.js 的 DOM 事件绑定是薄封装层, 核心逻辑已通过回调函数解耦
- 直接调用 moveSnake/spawnFood/transition 等纯函数可以完整验证游戏逻辑流程
- 不依赖 DOM 环境, 测试运行更快更稳定
- 代码覆盖率重点在于逻辑正确性, 而非 DOM 事件绑定

### D-003: 异常输入测试验证 toThrow 而非静默处理
**背景**: QA 报告要求测试 moveSnake 的异常输入 (空数组、无效方向)。

**选项**:
1. 修改 moveSnake 添加防御性检查, 返回特殊值
2. 保持现有实现, 测试验证异常抛出

**决策**: 选项 2 -- 测试验证 toThrow

**原因**:
- 这是 hot 迭代, 只修复测试不足的问题, 不改动业务代码架构
- moveSnake 的调用方 (main.js tick()) 总是保证传入有效参数 (蛇已初始化, 方向已验证)
- "fail fast" 原则: 在开发阶段暴露参数错误比静默返回错误值更有价值
- TypeError 是 JavaScript 对 undefined 属性访问的自然行为, 无需额外代码

### D-004: 食物边界测试保留重复用例
**背景**: 原有 food.test.js 已有 "returns null when the board is completely full" 测试。

**决策**: 新增更细粒度的边界用例, 与原有用例共存

**原因**:
- 原有用例在 20x20 网格上测试满盘
- 新增 1x1 网格用例测试极端边界 (最小网格)
- 新增 2x2 网格用例测试小网格部分占用
- 每个用例验证不同的边界条件, 不完全等价

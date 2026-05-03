# 技术决策记录: 编写贪食蛇

## 决策 1: 单文件 vs 多文件 JavaScript
- **选项 A**: 将游戏引擎拆分为多个模块文件 (engine.js, renderer.js, input.js)
- **选项 B**: 所有逻辑放在单个 game.js 中，使用注释分区组织
- **选择**: 选项 B
- **理由**: 需求要求"用浏览器直接打开 index.html 即可运行"，多文件 ES Module 需要本地 HTTP 服务器 (file:// 协议不支持 ES Module 的 CORS 限制)。单文件方式保证双击打开即可运行，同时通过详细的 JSDoc 注释和分区注释保持代码可读性。

## 决策 2: 游戏循环实现方式
- **选项 A**: setInterval 控制蛇移动 + setInterval 控制渲染
- **选项 B**: requestAnimationFrame 统一循环 + 时间累积器控制移动频率
- **选择**: 选项 B
- **理由**: requestAnimationFrame 与显示器刷新率同步，渲染更流畅且省电。时间累积器确保蛇的移动速度在不同帧率设备上保持一致。满足 NFR-002 要求。

## 决策 3: 等级系统参数
- **配置**:
  - 初始速度: 150ms/格 (BASE_INTERVAL)
  - 每级加速: 12ms (SPEED_DECREMENT)
  - 最低速度: 50ms/格 (MIN_INTERVAL)
  - 升级条件: 每 5 个食物 (FOOD_PER_LEVEL)
- **理由**: 150ms 的初始速度对新手友好；每级减少 12ms 使加速感明显但不突变；50ms 的下限保证游戏始终可操控，不会因速度过快而无法反应。理论上可在约 9 级时达到最高速度。

## 决策 4: 移动端检测策略
- **选项 A**: JavaScript 检测 UserAgent
- **选项 B**: CSS 媒体查询 `@media (pointer: coarse)` + `max-width`
- **选择**: 选项 B
- **理由**: CSS 媒体查询更可靠，`pointer: coarse` 直接检测触摸能力而非依赖 UA 字符串。同时保留 `max-width` 条件作为备用。虚拟方向键按钮始终存在于 DOM 中，仅通过 CSS 控制显示/隐藏，简化了 JavaScript 逻辑。

## 决策 5: 深色主题配色方案
- **主色调**: #0a0e17 (深蓝黑) 背景 + #22c55e (绿色) 蛇身/强调色 + #ef4444 (红色) 食物
- **理由**: 绿色是贪食蛇游戏的传统配色，在深色背景上对比度高且不刺眼。食物使用红色与蛇身形成鲜明对比，容易辨识。分数/等级使用不同的强调色 (绿/黄/蓝) 在视觉上快速区分。

## 决策 6: 高分持久化
- **方案**: localStorage 存储，try-catch 容错
- **理由**: localStorage 是最简单的浏览器端持久化方案，无服务端依赖。使用 try-catch 包裹以兼容隐私模式或 localStorage 被禁用的情况。

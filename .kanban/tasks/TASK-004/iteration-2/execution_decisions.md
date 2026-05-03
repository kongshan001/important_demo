# 技术决策记录 (Iteration 2)

## 决策 1: 使用 DOM API 替代 innerHTML

**背景:** code_reviewer 指出 `_updateOverlay` 中使用 innerHTML 存在 XSS 风险。虽然本项目中分数值由内部数字生成、不来自用户输入，实际被攻击的可能性极低，但作为防御性编程的最佳实践，仍然应当修复。

**决策:** 使用 `document.createElement` / `document.createTextNode` 手动构建 DOM 树，保留 CSS class 样式。

**替代方案考虑:**
- 方案 B: 使用 textContent 完全去除 span 元素 -- 会导致 CSS 样式丢失，影响 UI 显示效果。
- 方案 C: 使用 DOMPurify 等库 -- 过度工程化，引入不必要的依赖。

**理由:** 手动 DOM 操作是原生 API，零依赖，既安全又保留样式。提取辅助方法使代码保持简洁。

---

## 决策 2: 基于 requestAnimationFrame timestamp 计算 delta time

**背景:** 道具计时器 (widen / slow) 原来使用硬编码 16.67ms 递减，假设每帧恰好 60fps。在帧率波动时会导致道具持续时间不准确: 低帧率时道具效果持续过长，高帧率时过短。

**决策:** 从 RAF 回调的 timestamp 参数计算帧间 delta，传递给 `_update(delta)`，计时器使用真实 delta 递减。

**替代方案考虑:**
- 方案 B: 使用 performance.now() 在每帧开始时取时间差 -- 与方案 A 本质相同，但不如直接用 RAF 提供的 timestamp 简洁。
- 方案 C: 将计时器逻辑改为 "记录激活时间，检查是否过期" -- 语义更清晰但需重构更多代码。

**理由:** 改动最小，仅在 `_loop` 中增加一行 delta 计算，将硬编码常量替换为变量。对现有代码结构侵入性最低。

---

## 决策 3: 使用 _initialDurability 快照修复 score getter

**背景:** 文档说 score 基于 "原始耐久度" (original durability)，但实际使用 `this.durability` (当前耐久度)。这意味着被击中一次后的 3 耐久砖块 (durability 降到 2) 分数从 40 变为 20，不符合 "高耐久砖块分数更高" 的设计意图。

**决策:** 在构造函数中保存 `_initialDurability`，score getter 读取此不可变快照。

**替代方案考虑:**
- 方案 B: 修改文档而非代码 -- 但当前行为确实不符合游戏设计直觉，分数应反映砖块的固有难度。
- 方案 C: 使用 `this.durability + hitCount` 推算 -- 间接且脆弱，不如直接保存初始值。

**理由:** 保存初始值是最直接、最可靠的方案。一个额外的实例字段对内存和性能的影响可以忽略不计。

---

## 决策 4: 状态机测试覆盖策略

**背景:** state.js 是纯逻辑模块，无 DOM 依赖，是理想的测试对象。iteration-1 的 code_reviewer 指出缺少此模块的测试。

**决策:** 系统性地测试所有合法转换 (8 条路径)、所有非法转换 (8 条路径)、便利 getter、多步场景、以及 States 常量冻结验证。共 24 个测试用例。

**理由:** 状态机是游戏控制流的核心。非法转换若被意外允许会导致游戏进入不可预测的状态。完整覆盖确保状态机行为完全可预测。

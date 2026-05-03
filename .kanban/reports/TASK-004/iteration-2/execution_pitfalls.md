# 执行陷阱与问题记录 (Iteration 2)

## 问题 1: innerHTML 替换需要保留样式 class

**陷阱:** 直接将 innerHTML 替换为 textContent 会丢失 `<span class="score-display">` 和 `<span class="high-score">` 这类带 CSS class 的元素结构，导致样式丢失。

**解决方法:** 使用 `document.createElement` + `document.createTextNode` 手动构建 DOM 树，将 className 设置在 span 元素上，既避免了 innerHTML 的 XSS 风险，又保留了样式。提取了 `_setScoreDisplay` 和 `_setScoreAndRestart` 两个私有辅助方法以减少重复代码。

## 问题 2: delta time 计算的边界处理

**陷阱:** `_loop` 方法第一帧没有前一帧的 timestamp，若不做处理会导致 delta 为 NaN 或极大的负值。

**解决方法:** 引入 `_lastTimestamp` 字段，初始为 null。第一帧时 delta 默认为 16.67ms (约 60fps)，之后每帧计算 `timestamp - lastTimestamp` 获得真实 delta。`_restart` 中重置 `_lastTimestamp` 无需额外处理，因为 RAF timestamp 是单调递增的绝对时间。

## 问题 3: Brick.score 需要在 hit() 后保持不变

**陷阱:** 原实现中 `score` getter 基于 `this.durability`，而 `hit()` 会递减 `durability`。这意味着同一个砖块在每次被击中后分数会变化，导致高耐久砖块的最后一下击杀分数极低，不符合游戏设计意图。

**解决方法:** 在构造函数中存储 `_initialDurability` 作为不可变快照，`score` getter 改为读取 `_initialDurability`。`color` getter 仍然读取 `this.durability`，因为颜色确实应该随损伤变化。

## 问题 4: 状态机测试需要覆盖所有非法转换

**陷阱:** 容易只测试合法转换而忽略非法转换。非法转换测试确保状态机不会在意外情况下跳转到错误状态。

**解决方法:** 系统性地遍历所有 "状态 x 目标状态" 组合中的非法路径，共编写了 8 个非法转换测试用例，加上 5 个多步场景测试，确保状态机行为完全可预测。

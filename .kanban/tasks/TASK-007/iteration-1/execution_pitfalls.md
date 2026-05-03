# 执行陷阱与问题记录: 编写推箱子游戏

## 遇到的问题

### 1. 关卡数据箱子/目标数量不匹配

**问题:** 初次编写的关卡 3、4、5 的箱子数量与目标点数量不一致。这是手写推箱子关卡时的常见错误 -- 在文本格式中 `$` (箱子) 和 `.` (目标点) 容易遗漏或多余。

**解决:** 通过编写验证脚本 (`parseLevel` + 计数比较) 逐关卡检查, 发现不匹配后修正地图数据。在 `levels.test.js` 中添加了 "should have equal box count and target count for all levels" 测试用例来防止回归。

**教训:** 手写关卡数据后必须立即验证 box/target 数量一致。最好在 `parseLevel` 中加入断言或使用 `isValidLevel()` 过滤。

### 2. 粒子配置常量位置混淆

**问题:** `createParticle()` 函数引用 `PARTICLE.PARTICLE_LIFETIME`, 但该常量最初定义在 `ANIM` 配置对象中 (`ANIM.PARTICLE_LIFETIME`), 导致粒子生命周期为 `undefined * ... = NaN`。

**解决:** 将 `PARTICLE_LIFETIME` 重命名为 `LIFETIME` 并移入 `PARTICLE` 配置对象中, 使粒子系统的所有配置项内聚在一处。

**教训:** 配置常量的分组归属需要谨慎。粒子系统的所有参数应集中在 `PARTICLE` 对象中, 而非分散到 `ANIM` 中。

### 3. 渲染器 drawBoxes 动画计算引用未定义变量

**问题:** `drawBoxes()` 中的动画 lerp 计算使用了 `toX`/`toY` 变量名, 但实际对象属性为 `mb.toX`/`mb.toY`, 导致运行时引用错误。

**解决:** 将 `bx = fromX + (toX - fromX) * progress` 修正为 `bx = mb.fromX + (mb.toX - mb.fromX) * progress`。

**教训:** Canvas 渲染代码中的变量引用需要仔细检查, 由于 Canvas API 不会抛出有意义的错误 (只是不绘制或绘制异常), 这类 bug 容易被忽略。

### 4. 游戏控制器中历史系统的撤销/重做设计

**问题:** 初版的 `createHistory` 使用简单的 undo/redo 双栈模型, 但在实际游戏控制器中, 需要在 undo 时把当前状态推入 redo 栈, 在 redo 时把当前状态推入 undo 栈。初始设计中 `undo()` 只返回上一状态但不自动管理 redo 栈。

**解决:** 在 `createHistory` 中增加了 `pushRedo(state)` 方法, 由游戏控制器在执行 undo 时手动调用。虽然这增加了调用方的责任, 但保持了 history 模块的简单性和可测试性。

**教训:** 命令模式的撤销/重做系统需要在接口设计上明确 "谁负责维护双向栈的一致性"。简单的 undo/redo API 虽然方便, 但需要确保调用方不会遗忘 pushRedo。

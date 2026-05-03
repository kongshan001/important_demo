# 执行陷阱与问题记录

## 遇到的问题

### 1. getSnapshot 返回可变引用导致测试失败
**问题**: Game 类的 `getSnapshot()` 方法直接返回 `currentPiece` 和 `playfield` 的引用, 导致快照之间存在状态共享。测试中 `snap1` 和 `snap2` 指向同一对象, 旋转操作后 `snap1` 的数据也被修改。

**解决**: 在 `getSnapshot()` 中使用深拷贝:
```javascript
playfield: playfield.map(row => [...row]),
currentPiece: currentPiece ? { ...currentPiece, matrix: currentPiece.matrix.map(r => [...r]) } : null,
```

### 2. lineClear 测试中行索引计算错误
**问题**: 测试 "should correctly shift non-contiguous cleared rows" 中使用 `TOTAL_ROWS - 1` (即行 21) 作为期望位置, 但实际清除行 17 和 19 后, 行 18 的内容被移到新场地索引 19 的位置。

**解决**: 修正期望值为 `result.newPlayfield[19][0]`, 与实际 clearLines 算法的行排列逻辑一致。clearLines 的实现是: 先添加 N 个空行, 再追加所有非满行, 因此非满行的位置取决于被清除行的分布。

### 3. 方块生成 X 偏移
**问题**: I 方块使用 4x4 矩阵, 其他方块使用 3x3 矩阵。使用相同的 SPAWN_X 会导致 I 方块偏左。

**解决**: 在 `spawnPiece()` 中为 I 方块单独调整 X 偏移: `currentPiece.x = SPAWN_X - 1`。

## 潜在风险

### 1. 渲染器未做单元测试
Canvas 渲染器 (renderer.js, ui.js) 依赖 DOM 环境, 当前测试环境中无法直接测试 Canvas 绑定操作。这些模块的逻辑相对简单 (主要是绘制调用), 风险较低。

### 2. DAS 自动重复移动
InputManager 实现了 DAS (延迟自动移动), 但当前实现中 `consumeActions(dt)` 的 DAS 计时器会在第一次超过阈值时产生多个重复动作, 可能在极端帧率下行为不一致。后续可优化为更精确的帧间隔计算。

### 3. localStorage 兼容性
高分存储使用 localStorage, 在 Node.js 测试环境中不可用。当前通过 try-catch 静默处理, 但这意味着测试无法验证高分存储逻辑。

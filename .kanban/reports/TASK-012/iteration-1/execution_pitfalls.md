# 执行陷阱: 编写弹球台游戏

## 遇到的问题和解决方法

### 1. 碰撞法线方向不一致
**问题**: circleVsSegment的碰撞法线方向测试与实际实现不匹配。实现中法线方向从最近点指向圆心（即指向圆心方向），而测试预期法线从表面向外指（远离圆心）。
**解决**: 修正测试预期，使其与实际法线方向一致。法线方向 `vecNormalize(vecSub(circleCenter, closestPoint))` 指向圆心，这是正确的分离方向。

### 2. bounceResponse计算公式中测试预期错误
**问题**: computeBounceVelocity使用公式 `vel - (1 + restitution) * dot * normal`，其中 `dot = vecDot(vel, normal)`。当 `vel=(0,100), normal=(0,-1)` 时，`dot=-100`，结果为 `(0,100) - (2)(-100)(0,-1) = (0,-100)`。测试初始预期为 `(0,100)` 是错误的。
**解决**: 重新计算数学公式，修正测试预期值。

### 3. 连击系统设计冲突
**问题**: 初始实现的连击逻辑排除了连续相同类型碰撞体的连击（"lastHitType !== entityType" 条件），但需求和测试预期任何bumper/slingshot连续碰撞都应触发连击。
**解决**: 移除对碰撞体类型的过滤条件，改为所有bumper/slingshot碰撞都增加连击计数。

### 4. 集成测试中drain检测不触发
**问题**: 集成测试通过getBalls()获取球引用并直接设置position，但drain检测在update循环中发生。球在下一帧经过重力更新和位置更新后可能改变位置。此外，等待球(waitingBall)在每帧被强制重置到弹射器位置，无法通过直接设置位置来drain。
**解决**: 修改集成测试策略：先发射等待球(launchBall)，再强制设置位置到画布底部以下来触发drain。使用drainActiveBall辅助函数封装drain逻辑。

### 5. vecPerp返回-0而非+0
**问题**: JavaScript中 `-0 !== 0` (使用Object.is比较)，vecPerp(vec2(1,0))返回{x: -0, y: 1}，其中-0是合法但与+0不完全相同的值。
**解决**: 测试中使用toBeCloseTo替代toBe，避免严格相等比较-0和+0。

### 6. renderer.js覆盖率0%
**问题**: renderer.js依赖Canvas 2D API，无法在Node.js测试环境中测试。
**解决**: 这是预期行为，与space-invaders项目一致。渲染模块的测试需要浏览器环境或更复杂的mock。整体覆盖率仍达到81%。

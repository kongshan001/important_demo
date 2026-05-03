# 技术决策记录

## 1. 迷宫数据格式
- **决策**: 使用字符矩阵 (string[]) 定义迷宫, '#' 表示墙, '.' 表示豆子, 'o' 表示能量豆
- **原因**: 与需求规格一致, 且直观易读; parseMaze 作为纯函数输出结构化数据 (Set<string>)

## 2. 位置表示
- **决策**: 使用 "x,y" 字符串作为 Set 的 key 表示位置
- **原因**: Set.has() 查找 O(1), 比 Object 查找更语义化; 字符串 key 避免了对象引用比较问题
- **权衡**: 每次查找需要字符串拼接, 但对于网格游戏 (28x26) 性能完全可接受

## 3. 状态管理
- **决策**: 使用 immutable 更新模式 -- 每次状态变更返回新对象
- **原因**: 便于测试 (不依赖执行顺序), 便于 undo/redo 扩展, 与 Sokoban 项目模式一致
- **权衡**: 每帧创建新对象有 GC 压力, 但对于 60fps 的网格游戏可忽略

## 4. 幽灵 AI 架构
- **决策**: 全部纯函数 + getGhostTarget 统一分发
- **原因**: 纯函数便于单元测试, 可以独立验证每种 AI 策略; getGhostTarget 根据性格+模式组合决策
- **细节**:
  - Blinky: 直接追踪 pacman 坐标
  - Pinky: 目标 = pacman + dir * 4
  - Inky: 目标 = 2 * (pacman + dir*2) - blinky (向量翻转)
  - Clyde: 距离 > 8 追踪, 否则回角落

## 5. BFS 寻路
- **决策**: 使用 BFS (而非 A*) 计算到目标的最短路径
- **原因**: 网格游戏中 BFS 和 A* 性能差异小; BFS 实现简单, 保证最短路径; 纯函数无副作用
- **细节**: bfsNextDirection 从当前位置向所有非反向方向 BFS, 选择距离目标最近的方向

## 6. 粒子系统
- **决策**: 工厂模式 + age/lifetime 淘汰机制
- **原因**: 与 Sokoban 项目模式一致; 简单直观, 易于扩展新的粒子类型
- **类型**: eat-dot (4粒子), eat-ghost (12粒子), death (20粒子), score-float (文字上飘)

## 7. 渲染分离
- **决策**: renderer.js 接收 snapshot 数据, 不持有游戏状态引用
- **原因**: 渲染与逻辑完全解耦; renderer 只关心当前帧的快照数据, 便于测试 (传入 mock 数据)

## 8. 游戏循环
- **决策**: 使用 requestAnimationFrame + dt 累加器控制移动节拍
- **原因**: 保证 60fps 渲染; 基于时间间隔的移动确保不同帧率下速度一致
- **细节**: pacmanMoveAccum 和 ghostMoveAccum 累加 dt, 超过间隔时触发移动

## 9. 配置常量管理
- **决策**: 所有魔术数字抽取到 config.js, 按类别分组 (CELL, GAME_STATE, DIRECTION, ACTION, RENDER, ANIM 等)
- **原因**: 需求明确要求零魔术数字; 集中管理便于调参和代码审查

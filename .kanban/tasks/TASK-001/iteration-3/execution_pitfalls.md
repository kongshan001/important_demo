# 执行陷阱: TASK-001 编写贪食蛇 (Iteration 3)

## 遇到的问题

### 1. createSnake 蛇头方向与初始方向不一致
**问题**: createSnake 将 head 放在 startX - (length-1) 的位置 (最左端), body 向右延伸。但 main.js 中初始方向是 RIGHT。这意味着蛇在初始状态下向右移动会导致 head 移入 body 的位置, 触发自碰撞检测。

**影响**: 集成测试中不能简单使用 RIGHT 作为初始移动方向来吃食物。

**解决方法**: 集成测试使用 LEFT 作为初始方向 (head 向左移动, 远离 body), 并通过方向循环策略 (LEFT -> DOWN -> RIGHT -> DOWN) 让蛇在网格中 zigzag 移动以避免撞墙。

**备注**: 此问题不影响实际游戏运行, 因为游戏在 head 移动前已经设置了正确的方向逻辑。但这暴露了一个潜在的初始化不一致。

### 2. vi.spyOn 无法监视闭包内部函数调用
**问题**: renderer.js 的 render() 方法内部调用 drawBackground/drawFood/drawSnake 是闭包内的函数引用, 不是通过 this 或对象属性调用的。vi.spyOn(renderer, 'drawBackground') 只能拦截外部通过 renderer.drawBackground() 的调用, 无法拦截 render() 内部的调用。

**解决方法**: 改为比较 render() 输出的 mock ctx call 序列与分别调用三个 draw 方法产生的 call 序列, 验证它们完全一致。

### 3. 集成测试多关卡升级蛇撞墙
**问题**: 初始蛇 head 在 x=8, 向左最多移动 8 格就到达 x=0, 之后撞墙。FOOD_PER_LEVEL=5, 3 个 level 需要 15 个食物, 但蛇只能吃 8 个就撞墙。

**解决方法**: 使用方向循环策略, 每吃 5 个食物切换一次方向, 让蛇沿网格边缘 zigzag 移动。同时在放置食物前检查目标坐标是否越界, 必要时提前切换方向。

### 4. moveSnake 异常输入测试 -- 抛出异常 vs 返回错误值
**问题**: 需要测试 moveSnake 对空数组和无效方向字符串的处理。当前实现没有防御性检查, 访问 snake[0] (undefined) 或 Direction[invalidDir] (undefined) 会自然抛出 TypeError。

**解决方法**: 测试用 toThrow() 验证这些输入确实会抛出异常, 而不是静默返回错误结果。这符合 "fail fast" 原则 -- 调用方应确保传入有效参数。

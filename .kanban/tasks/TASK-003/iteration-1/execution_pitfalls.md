# 执行陷阱: 编写2048数字合并游戏

## 遇到的问题与解决方法

### 1. Node 环境缺少浏览器 API (localStorage, document)

**问题**: state.js 和 input.js 直接引用 `localStorage` 和 `document`, 在 Vitest 的 Node 环境中这些全局对象不存在, 导致测试全部失败。

**错误信息**: `ReferenceError: localStorage is not defined` / `ReferenceError: document is not defined`

**解决方法**:
- 创建 `tests/setup.js` 提供 localStorage 和 document 的 mock 实现
- 在 `vitest.config.js` 中配置 `setupFiles: ['tests/setup.js']`
- localStorage mock 使用内存对象模拟 getItem/setItem/removeItem/clear
- document mock 使用内部 listeners 对象记录 addEventListener 注册的回调, 并通过 `_listeners` 属性暴露给测试

### 2. input.js 测试中 document 监听器捕获方式不匹配

**问题**: 第一版 input.test.js 使用 `vi.spyOn(document, 'addEventListener')` 拦截监听器, 但 `document` 是 setup.js 中创建的普通对象, `bind` 操作导致类型错误。

**错误信息**: `TypeError: document.addEventListener.bind is not a function`

**解决方法**:
- 改为直接使用 `document._listeners` 获取注册的监听器
- 使用 `beforeAll` 一次性注册并捕获 keydown listener
- 注意 setup.js 将 listener 直接存储为函数 (`push(fn)`), 不是对象

### 3. _listeners 数组访问方式错误 (.fn 后缀)

**问题**: createMockElement() 将 listener 存为 `{ fn, opts }` 对象, 但 setup.js 的 document mock 将 listener 直接存为裸函数。测试中混淆了两种存储格式。

**错误信息**: `TypeError: listener is not a function` (因为取到的是 undefined)

**解决方法**: 统一认知 -- document._listeners 存裸函数, mock element._listeners 存 `{ fn, opts }` 对象。键盘测试用 `document._listeners.keydown[x]` 直接取函数。

### 4. ES Module 缓存导致 beforeEach 重置无效

**问题**: 尝试在每个 test 的 beforeEach 中重置 `document._listeners.keydown = []`, 希望 initKeyboardInput 重新注册到新数组。但 setup.js 的 addEventListener 闭包引用的是原始 `listeners` 对象, 赋值新数组不会被 addEventListener 使用。

**解决方法**: 改用 `beforeAll` 策略 -- 只调用一次 initKeyboardInput, 所有测试共享同一个 listener 和 handlers, 通过 mockClear 清理调用记录。

### 5. moveGrid 不应修改输入 grid

**问题**: 初始版 moveGrid 直接修改传入的 grid, 导致调用者持有的引用被污染, 无法正确测试"移动前后对比"。

**解决方法**: moveGrid 内部先调用 `cloneGrid(grid)` 创建深拷贝, 在拷贝上执行移动操作。cloneGrid 会保留 tile 的 id 属性。

### 6. 方块定位方式: CSS Grid vs 绝对定位

**问题**: CSS Grid 布局中, 绝对定位的子元素不参与 grid flow, 需要手动计算 top/left 像素坐标。

**解决方法**: renderer.js 中使用硬编码的 CELL_SIZE=80, CELL_GAP=8, GRID_PADDING=10 计算每个方块的像素位置。这些值需要与 style.css 中的 CSS 变量保持一致。

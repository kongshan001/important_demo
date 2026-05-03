# 执行问题记录: TASK-013 Iteration 3

## 遇到的问题与解决方法

### 1. Express 路由匹配优先级导致空路径检查被绕过
- **问题**: 初始修复仅在 `/api/docs/*` 通配符路由中添加空路径检查，但 Express 4 将 `/api/docs/` 匹配到 `/api/docs` 精确路由（不带通配符），因为 Express 在匹配前会将尾部斜杠规范化。因此 `/api/docs/` 由列表处理程序处理，返回 200 而非 400。
- **解决**: 同时在 `/api/docs` 精确路由中添加 `req.originalUrl.endsWith('/')` 检查，在列表处理程序之前拦截尾部斜杠请求。
- **学到的**: Express 路由匹配中，`/api/docs/` 和 `/api/docs` 在默认路由匹配中可能被视为相同，需要在精确路由中额外检查 originalUrl。

### 2. Express 路径规范化导致路径遍历测试失败
- **问题**: HTTP 请求 `/api/docs/../package.json` 被 Express 路由器在内部规范化为 `/api/package.json`，完全不匹配 `/api/docs/*` 路由，返回 Express 默认 404 而非自定义 403。
- **解决**: 这实际上是 Express 框架自身提供的一层防护。测试策略调整为：
  - HTTP 级别测试：验证遍历请求不返回 200（被 Express 阻止）
  - 代码逻辑级别测试：直接验证 `path.resolve + startsWith` 检查逻辑的正确性
- **学到的**: 不要假设 HTTP 请求路径会原样传递到路由参数中，Express 会做路径规范化。

### 3. 测试中服务器启动时序问题
- **问题**: 初始版本的服务器启动等待逻辑不够健壮，导致测试在服务器未就绪时就开始发送请求（ECONNREFUSED）。
- **解决**: 改用同时监听 stdout/stderr 事件 + 3 秒超时的混合策略，确保服务器有足够时间绑定端口。
- **学到的**: 子进程的 stdout 事件可能在 Express 完成端口绑定之前就触发，需要额外的延迟等待。

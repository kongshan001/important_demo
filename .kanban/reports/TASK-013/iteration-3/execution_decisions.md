# 技术决策记录: TASK-013 Iteration 3

## 决策 1: DOMPurify FORBID_TAGS 选择

**决策**: 在 FORBID_TAGS 中添加 `['form', 'input', 'button', 'select', 'textarea']` 五个标签，而非仅添加 `'form'`。

**原因**: QA 报告仅提到 `<form>` 标签穿透问题，但钓鱼攻击通常组合使用 form + input + button。仅禁止 form 标签，攻击者仍可通过 `<input>` 配合 JavaScript 执行交互式攻击。将所有表单相关元素一并禁止是更安全的纵深防御策略。

## 决策 2: 错误消息脱敏策略

**决策**: 移除所有错误响应中的 `detail` 字段（包含 `err.message`），统一返回通用错误描述。对于 `/api/docs/*` 使用 `'Internal server error'`，其他端点保留有意义的错误类型描述（如 `'Failed to read config.json'`）但不包含实现细节。

**原因**: `err.message` 可能包含文件系统路径（如 `ENOENT: no such file '/Users/xxx/.kanban/...'`），泄露服务器内部结构。保留错误类型描述有助于前端调试，同时不暴露敏感信息。

## 决策 3: 测试框架选择

**决策**: 使用 Node.js 原生 `http` 模块编写测试，不引入 mocha/jest 等框架。

**原因**: QA 报告指出这是 Vue CDN 项目无法使用传统测试框架。dashboard 项目的 package.json 未配置测试框架，且项目定位为轻量级可视化工具。原生 http 模块足以验证 API 端点的安全行为，无需引入额外依赖。测试脚本通过 `npm test` 即可运行。

## 决策 4: 路径遍历测试策略

**决策**: 采用双层测试策略 -- HTTP 级别验证请求被阻止（不返回 200），代码逻辑级别验证 `path.resolve + startsWith` 检查正确工作。

**原因**: Express 框架在路由匹配前会对 URL 进行路径规范化，将 `/api/docs/../package.json` 转换为 `/api/package.json`，这意味着遍历攻击在到达业务代码之前已被 Express 路由层阻止。两个测试层分别验证：框架级防护（HTTP 测试）和应用级防护（代码逻辑测试），确保纵深防御。

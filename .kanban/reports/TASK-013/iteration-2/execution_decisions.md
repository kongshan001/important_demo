# 技术决策记录: TASK-013 Iteration 2

## 决策 1: XSS 修复采用服务端净化方案

**选项**:
- A: 服务端使用 `isomorphic-dompurify` 净化 marked 输出
- B: 前端引入 DOMPurify CDN 净化服务端返回的 HTML

**选择**: 方案 A

**理由**:
- 安全修复在服务端完成，前端无需任何修改
- 单点净化，不依赖前端行为
- `isomorphic-dompurify` 无浏览器依赖，适合 Node.js 环境
- 减少前端 CDN 依赖和加载时间

## 决策 2: 路径遍历防护使用 path.resolve + startsWith

**方案**: 使用 `path.resolve()` 解析请求路径，检查是否以 docsDir + path.sep 开头

**理由**:
- Node.js 官方推荐的安全路径验证模式
- 正确处理 symlinks 和相对路径（`../`）
- 双重检查（`=== docsDir || startsWith(docsDir + path.sep)`）确保既允许访问 docs 目录本身，也允许其子路径

## 决策 3: v-click-outside 采用方案 B（移除死代码）

**选项**:
- A: 注册 click-outside 自定义指令
- B: 移除模板中的 v-click-outside 引用

**选择**: 方案 B

**理由**:
- 现有 `@click="closeFilterMenu"` 在 `.kanban-columns` 上已实现相同效果
- 注册新指令增加代码复杂度，无额外收益
- 移除死代码符合代码清理原则

## 决策 4: Composable 拆分采用依赖注入模式

**方案**: 共享 ref 在 KanbanBoard setup() 中声明，通过参数注入到需要的 composable

**理由**:
- 避免循环依赖（useTaskDetail 和 useReportViewer 共享 taskDetail）
- 每个 composable 职责单一，可独立测试
- Vue 3 Composition API 的标准实践

## 决策 5: JSON 查看器暗色主题使用相同变量值

**方案**: `:root` 和 `[data-theme='dark']` 中的 JSON 查看器变量使用相同的颜色值

**理由**:
- JSON 查看器背景 (`--bg-json-viewer`) 在两种主题下都是深色
- Catppuccin 颜色在深色背景上可读性良好，无需区分
- 如果将来需要调整暗色主题的 JSON 颜色，只需修改变量值

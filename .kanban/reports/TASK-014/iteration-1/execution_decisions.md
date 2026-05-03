# ST-003 技术决策记录

## 1. 知识条目存储格式选择 Markdown 而非 JSON
- **原因**: knowledge-log.md 是给人阅读的知识库，Markdown 格式便于在编辑器中直接查看和搜索，也便于 git diff 追踪变更
- **权衡**: JSON 格式更易于 jq 程序化处理，但降低了可读性
- **决定**: 使用 Markdown，编号采用 K001 三位数字便于 grep 和排序

## 2. kanban_knowledge_search 使用两阶段匹配策略
- **原因**: 关键词可能出现在标题、分类、描述等不同位置，单一 grep 上下文窗口难以覆盖所有情况
- **实现**: 第一阶段精确匹配标题行，第二阶段使用宽上下文 (-B 5) 匹配正文，最后用 sed 提取 ### 到 --- 之间的完整条目
- **优势**: 无论关键词出现在条目的哪个字段，都能返回完整的条目内容

## 3. 归档确认的双层检查设计
- **原因**: 防止单一检查点被绕过
- **实现**:
  - kanban_decide: 在用户决定 approve_and_archive 时打印确认消息并记录到 user_decision
  - kanban_archive_task: 在执行归档前校验 user_decision.action 是否为 approve_and_archive 或 abort
- **安全考量**: 即使有人直接调用 kanban_archive_task 绕过 decide，也会被第二层检查拦截

## 4. kanban_progress 的全局概览仅扫描归档目录
- **原因**: 全局概览的目的是展示已完成任务的趋势，活跃任务仍在进行中不应出现在概览中
- **实现**: 仅遍历 archive/*.json，避免将未完成任务纳入概览

## 5. 测试使用 get_latest_task_id 辅助函数
- **原因**: 测试不应硬编码 TASK-001，因为 _next_task_id 的结果取决于文件系统状态
- **实现**: 扫描 tasks/ 目录获取最新创建的 task ID，确保测试与 ID 无关

## 6. retrospective 转换的向后兼容设计
- **原因**: 旧任务可能使用不含 retrospective 阶段的 workflow.json，新代码不能破坏这些任务的流转
- **实现**: guard_check_transition 在运行时通过 jq 解析 workflow.json 的 phases 数组，判断 retrospective 是否存在
  - 存在 retrospective: evaluate -> retrospective 合法，evaluate -> user_decision 非法
  - 不存在 retrospective: evaluate -> user_decision 合法（旧流程），evaluate -> retrospective 非法
- **优势**: 零配置切换，新旧工作流完全由 workflow.json 内容决定

## 7. retrospective 允许回退到 plan/execute
- **原因**: 复盘阶段可能发现需要重新迭代，应允许从 retrospective 直接回到 plan 或 execute
- **实现**: guard_check_transition 中 retrospective case 允许 plan 和 execute 作为目标
- **安全考量**: 仍阻止 retrospective -> archive 和 retrospective -> evaluate，防止跳过必要阶段

## 8. workflow_next_after_evaluate 提供阶段发现能力
- **原因**: 编排器在 evaluate 完成后需要知道下一个阶段，且逻辑应集中在 workflow.sh 中
- **实现**: workflow_has_retrospective + workflow_next_after_evaluate 封装了阶段发现逻辑
- **扩展性**: 未来新增阶段只需在 workflow.json 中添加定义，不需要修改编排器代码

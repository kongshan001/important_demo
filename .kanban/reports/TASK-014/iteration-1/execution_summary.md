# 执行总结: TASK-014 框架增强：引入 self-improve 机制

## 完成内容
- ST-003: 扩展 kanban.sh (done)
- ST-006: 扩展 FSM — 新增 retrospective 子阶段 (done)

### ST-003 修改文件清单
1. `.claude/skills/kanban/lib/kanban.sh` -- 主库文件，增加 6 个新函数，修改 3 个现有函数

### ST-003 新增函数 (3 个知识管理 + 1 个进度看板)
1. `kanban_knowledge_add` -- 添加知识条目到 knowledge-log.md，自动编号 K001, K002...
2. `kanban_knowledge_list` -- 列出知识条目，支持按分类过滤
3. `kanban_knowledge_search` -- 搜索知识条目，按关键词匹配后展示完整条目
4. `kanban_progress` -- 展示迭代评分趋势，支持单任务模式和全局概览模式

### ST-003 修改函数 (3 个)
1. `kanban_create_task` -- jq 构造 JSON 时增加 `requires_archive_confirmation: true` 字段
2. `kanban_decide` -- approve_and_archive 操作时增加确认检查，验证 requires_archive_confirmation 状态
3. `kanban_archive_task` -- 归档前检查 requires_archive_confirmation 和 user_decision，未确认则拒绝归档

### ST-003 新增测试文件
1. `.claude/skills/kanban/test/test_kanban_st003.sh` -- 32 个测试用例

### ST-006 修改文件清单
1. `.kanban/workflow.json` -- 在 evaluate 和 archive 之间插入 retrospective 阶段定义
2. `.claude/skills/kanban/lib/workflow.sh` -- 增加 retrospective 状态映射和 3 个辅助函数
3. `.claude/skills/kanban/lib/guard.sh` -- 增加 retrospective 转换验证和产物检查

### ST-006 修改详情

#### .kanban/workflow.json
- 在 `evaluate` 阶段之后、`archive` 阶段之前插入了 `retrospective` 阶段定义
- retrospective 阶段包含: id, name, required_artifacts (retrospective.md), required_checks (knowledge_extracted), agent (knowledge-manager), description, exit_condition
- 在 `user_decision` 中增加了 `prerequisite_phase: "retrospective"` 字段

#### .claude/skills/kanban/lib/workflow.sh
- `workflow_transition`: 增加 `retrospective` -> `retrospecting` 状态映射
- 新增 `workflow_has_retrospective()`: 检查 workflow.json 中是否存在 retrospective 阶段
- 新增 `workflow_next_after_evaluate()`: 根据配置自动返回 retrospective 或 user_decision
- 新增 `workflow_next_after_retrospective()`: 返回 user_decision

#### .claude/skills/kanban/lib/guard.sh
- `guard_check_transition`:
  - `evaluate -> retrospective`: 仅当 workflow.json 中存在 retrospective 阶段时允许
  - `evaluate -> user_decision`: 仅当 workflow.json 中不存在 retrospective 阶段时允许（向后兼容）
  - `retrospective -> user_decision`: 允许
  - `retrospective -> plan|execute`: 允许（支持迭代回退）
- `guard_check_artifacts`: 增加 retrospective 阶段产物检查，要求 retrospective.md

### ST-006 新增测试文件
1. `.claude/skills/kanban/test/test_retrospective.sh` -- 23 个测试用例

## 实现决策
- **向后兼容**: guard_check_transition 动态读取 workflow.json 判断 retrospective 是否存在。旧任务（workflow.json 中无 retrospective）仍走 evaluate -> user_decision 的原始路径
- **阶段发现**: 使用 jq 解析 workflow.json 的 phases 数组，而非硬编码，确保扩展性
- **状态命名**: retrospective 阶段的 task_status 为 "retrospecting"，与其他阶段命名风格一致
- **转换许可**: retrospective 允许转到 plan 和 execute，支持在复盘后决定重新迭代
- 知识管理函数使用 knowledge-log.md（Markdown 格式）存储条目，而非 JSON，便于人工阅读和 git diff
- 知识条目编号采用 K001/K002 三位数字格式，支持自动递增
- 归档确认机制在两个层面实现: `kanban_decide` 记录用户显式决定，`kanban_archive_task` 在执行时校验

## 测试结果
- ST-003 测试文件: `.claude/skills/kanban/test/test_kanban_st003.sh` -- 32/32 passed
- ST-006 测试文件: `.claude/skills/kanban/test/test_retrospective.sh` -- 23/23 passed
- 总计: 55 passed, 0 failed

## 已知问题
- 无

# 需求分析: 框架增强 -- 引入self-improve-proj最佳实践

## 概述

从 self-improve-proj 项目（18轮自迭代的炼金术实验室游戏）中提炼可复用的框架级特性，增强当前 kanban 编排系统。本次任务是修改框架本身（`.claude/` 和 `.kanban/` 目录），不是产出游戏代码。

## 目标路径

- 代码产出根目录: `.claude/`（agents、rules、skills 等）
- 配置和数据: `.kanban/`（knowledge-log、workflow 配置等）
- 无需 `output_dir/task-name/` 约定（本次是框架增强，不是应用开发）

## 功能需求

### P0 -- 必须实现

#### FR-001: 知识沉淀系统 (Knowledge Log)
- 在 `.kanban/` 下新增 `knowledge-log.md` 文件
- 每条知识条目格式: `K001`, `K002`, ... 递增编号
- 每条包含: 编号、分类标签（架构/流程/工具/踩坑/优化）、描述、来源任务ID
- 在 `kanban.sh` 中新增知识管理 shell 函数: `kanban_knowledge_add`, `kanban_knowledge_list`, `kanban_knowledge_search`
- 每次迭代结束时支持从 execution_pitfalls.md 自动提取 lessons learned

#### FR-002: Engineering Rules 目录
- 创建 `.claude/rules/` 目录（当前不存在）
- 新增规则文件 `output-dir-convention.md`: 代码必须放在 `config.output_dir/task-name/` 下
- 新增规则文件 `agent-scheduling-coverage.md`: 评估阶段必须覆盖所有4角色（code_reviewer, qa, pm, designer）
- 新增规则文件 `documentation-first.md`: 每阶段必须产出对应文档
- 新增规则文件 `test-with-code.md`: 代码变更必须伴随测试
- Rules 文件用于在 agent 调度时作为上下文注入，确保各 agent 遵循统一的工程规范

### P1 -- 重要

#### FR-003: Knowledge Manager Agent
- 新增 `.claude/agents/knowledge-manager.md` agent 定义
- 职责: 迭代复盘、经验提取、知识索引维护
- 工具权限: 只读（类似评估 agent），额外允许写入 `.kanban/knowledge-log.md`
- 执行时机: 在 evaluate 阶段完成后、user_decision 之前执行
- 输入: 当前迭代的评估报告、execution_pitfalls.md、execution_decisions.md
- 输出: 更新 knowledge-log.md，在 report 目录生成 `retrospective.md`

#### FR-004: Researcher Agent
- 新增 `.claude/agents/researcher.md` agent 定义
- 职责: 技术调研、方案选型、竞品分析
- 执行时机: 在 plan 阶段可选调用（当任务涉及技术选型时）
- 工具权限: Read, Glob, Grep, Bash, Write
- 输出: 在 report 目录生成 `research_report.md`
- 此 agent 不影响主 FSM 流程，仅作为 plan 阶段的可选增强

### P2 -- 改进

#### FR-005: 进度趋势看板 (kanban_progress shell 函数)
- 在 `kanban.sh` 中新增 `kanban_progress()` 函数
- 展示迭代评分趋势（文本版柱状图或表格）
- 从 task JSON 的 history 和 reports 中提取评分数据
- 支持按 task 展示和全局展示两种模式

#### FR-006: 迭代复盘机制 (Retrospective)
- 在 FSM 流程中，evaluate 完成后、user_decision 之前增加 retrospective 子阶段
- 在 `workflow.json` 中增加 retrospective 阶段定义
- 在 `workflow.sh` 中增加 retrospective 转换逻辑
- 产出 `retrospective.md` 文档到 report 目录
- 自动提取经验到 knowledge-log.md
- 在 `guard.sh` 中增加 retrospective 产物检查

### P3 -- 锦上添花

#### FR-007: 质量趋势追踪
- 在 task JSON 的 history 条目中保存完整评分数据（当前 history 仅记录 phase/status/timestamp）
- 扩展 `workflow_complete_phase` 在 evaluate 完成时将4角色评分快照写入 history
- 新增 `kanban_score_history()` shell 函数展示评分历史
- 在 `kanban_iteration_summary` 中增加评分趋势对比

#### FR-008: Iron Rules 系统
- 在项目根目录创建 `CLAUDE.md` 文件
- 增加11条框架铁律（核心纪律约束），包括:
  1. Guard 不可绕过
  2. 产物完整性不可跳过
  3. 评估必须4角色全覆盖
  4. 热迭代仅限无架构问题
  5. 每阶段必须产出文档
  6. 知识必须沉淀
  7. worktree 必须清理
  8. 自迭代不超过上限
  9. 评分标准严格统一
  10. 变更必须伴随测试
  11. **归档需用户确认** — 任务归档不允许自动执行，必须等待用户明确确认后才执行归档和合并操作。创建任务时可标记 `requires_archive_confirmation: true`（默认），此时归档阶段必须通过 `/kanban decide --action approve_and_archive` 手动触发。

#### FR-009: 归档确认机制
- 在 `kanban_create_task` 中新增 `requires_archive_confirmation` 字段（默认 `true`）
- 修改归档流程: 当 `requires_archive_confirmation` 为 `true` 时，禁止自动进入 archive 阶段
- 用户必须通过 `/kanban decide --action approve_and_archive` 显式触发归档
- 归档操作包含: worktree 合并到主干 + 清理 worktree + 任务状态归档
- 此铁律确保用户始终对代码合并到主干拥有最终控制权

## 非功能需求

- NFR-001: 所有新增 shell 函数必须与现有 `kanban.sh` / `workflow.sh` 风格一致（setopt null_glob、KANBAN_DIR 变量等）
- NFR-002: 新增 agent 的 YAML frontmatter 格式必须与现有6个 agent 完全一致
- NFR-003: 不破坏现有 FSM 流程（plan -> execute -> evaluate -> user_decision -> archive）
- NFR-004: 新增的 retrospective 子阶段是可选增强，不影响已有任务的执行
- NFR-005: 所有新增文件使用 UTF-8 编码，换行符 LF

## 技术约束

- 目标目录路径: `.claude/` (agents, rules) 和 `.kanban/` (knowledge-log, workflow 配置)
- 新增文件清单:
  - `.claude/agents/knowledge-manager.md` -- 新 agent
  - `.claude/agents/researcher.md` -- 新 agent
  - `.claude/rules/output-dir-convention.md` -- 新规则
  - `.claude/rules/agent-scheduling-coverage.md` -- 新规则
  - `.claude/rules/documentation-first.md` -- 新规则
  - `.claude/rules/test-with-code.md` -- 新规则
  - `.claude/rules/archive-requires-confirmation.md` -- 新规则（归档必须用户确认）
  - `.kanban/knowledge-log.md` -- 知识日志
  - `CLAUDE.md` -- 框架铁律
- 修改文件清单:
  - `.claude/skills/kanban/lib/kanban.sh` -- 增加知识管理和进度函数
  - `.claude/skills/kanban/lib/workflow.sh` -- 增加 retrospective 子阶段
  - `.claude/skills/kanban/lib/guard.sh` -- 增加 retrospective 产物检查
  - `.claude/skills/kanban/lib/evaluator.sh` -- 扩展评分快照
  - `.kanban/workflow.json` -- 增加 retrospective 阶段定义
- 现有6个 agent 无需修改
- 现有7个 shell lib 文件中，4个需要修改（kanban.sh, workflow.sh, guard.sh, evaluator.sh），3个不动（recovery.sh, scheduler.sh, worktree.sh）

## 验收标准

- AC-001: `.claude/rules/` 目录已创建，包含4个规则文件，内容完整可执行
- AC-002: `.kanban/knowledge-log.md` 已创建，包含初始模板和种子条目
- AC-003: `kanban.sh` 中新增 `kanban_knowledge_add`, `kanban_knowledge_list`, `kanban_knowledge_search`, `kanban_progress` 函数，可通过 `source` 加载无报错
- AC-004: `.claude/agents/knowledge-manager.md` 已创建，YAML frontmatter 格式正确
- AC-005: `.claude/agents/researcher.md` 已创建，YAML frontmatter 格式正确
- AC-006: `workflow.json` 包含 retrospective 阶段定义
- AC-007: `workflow.sh` 支持 evaluate -> retrospective -> user_decision 的转换链
- AC-008: `guard.sh` 能检查 retrospective 阶段的产物（retrospective.md）
- AC-009: `evaluator.sh` 在 evaluate 完成时将评分快照写入 history
- AC-010: `CLAUDE.md` 包含10条 Iron Rules
- AC-011: 现有 FSM 流程（plan -> execute -> evaluate -> archive）仍可正常运行（向后兼容）
- AC-012: 所有新增 shell 函数通过语法检查（`bash -n` 或 `shellcheck`）

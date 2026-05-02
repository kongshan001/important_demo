---
name: kanban
description: "多 Agent 看板编排系统 — 任务创建、FSM 工作流、多角色评估、自迭代、并行调度"
---

# Kanban 多 Agent 编排系统

基于 FSM 的任务编排框架，将需求分析、编码执行、多角色评估、自迭代整合为标准化流程。

## 命令路由

当用户调用 `/kanban` 时，解析子命令并执行:

```
/kanban init                                    # 初始化 .kanban/ 目录
/kanban create "<title>" [--desc "<desc>"]      # 创建任务
/kanban status                                  # 查看看板状态
/kanban show <task_id>                          # 查看任务详情
/kanban run <task_id>                           # 运行任务 (完整 FSM 循环)
/kanban run <task_id> --phase <phase>           # 从指定阶段运行
/kanban decide <task_id> --action <action>      # 用户决策
/kanban recover [<task_id>]                     # 崩溃恢复
/kanban evolve-skills [--confirm]               # Skills 演化
/kanban score <task_id>                         # 查看评分
/kanban summary <task_id>                       # 迭代摘要
```

## 环境设置

每次执行前，source 所有 lib/*.sh:

```bash
KANBAN_DIR=".kanban"
SKILL_DIR="$(dirname "$0")"
for lib in "$SKILL_DIR"/lib/*.sh; do source "$lib"; done
```

---

## 各命令实现

### `/kanban init`

1. 执行 `kanban_init`
2. 确认输出: "Initialized kanban at .kanban/"

### `/kanban create "<title>" [--desc "<desc>"]`

1. 解析 title 和可选 description
2. 执行 `kanban_create_task "$title" "$description"`
3. 展示创建结果

### `/kanban status`

1. 执行 `kanban_status`

### `/kanban show <task_id>`

1. 执行 `kanban_show_task "$task_id"`

### `/kanban run <task_id> [--phase <phase>]`

这是核心编排命令。按 FSM 流程执行:

#### Phase 1: Plan

**触发条件:** `--phase plan` 或任务处于 pending/planning 状态

1. `workflow_transition "$task_id" "plan"`
2. 读取任务 title + description
3. 准备 dispatch 上下文:
   ```bash
   iter=$(jq -r '.iteration // 1' .kanban/tasks/${task_id}.json)
   mkdir -p .kanban/reports/${task_id}/iteration-${iter}
   ```
4. 使用 **planner Agent** (原生 `.claude/agents/planner.md`) 执行规划:
   - 传入任务上下文: task_id, title, description, worktree_path, report_dir, iteration
   - Agent 读取项目结构，分析需求
   - 产出 `requirements.md` + `task_breakdown.json` 到 report_dir
5. 检查产物:
   ```bash
   missing=$(guard_check_artifacts "$task_id" "plan")
   ```
   如果产物不完整，提示 Agent 补全
6. `workflow_complete_phase "$task_id"`

#### Phase 2: Execute

**触发条件:** Plan 完成后自动进入，或 `--phase execute`

1. 创建 worktree:
   ```bash
   worktree_create "$task_id" "$(jq -r '.worktree.branch' .kanban/tasks/${task_id}.json)"
   ```
2. `workflow_transition "$task_id" "execute"`
3. 读取 Plan 产物 (requirements.md, task_breakdown.json)
4. 使用 **executor Agent** (原生 `.claude/agents/executor.md`) 执行编码:
   - 传入: task_id, title, description, worktree_path, report_dir, iteration
   - Agent 读取 requirements.md 和 task_breakdown.json
   - 在 worktree_path 中编码实现 + 测试
   - 产出 `execution_summary.md`, `execution_pitfalls.md`, `execution_decisions.md`
5. 检查产物:
   ```bash
   missing=$(guard_check_artifacts "$task_id" "execute")
   ```
   如果产物不完整，提示 Agent 补全
6. `workflow_complete_phase "$task_id"`

#### Phase 3: Evaluate

**触发条件:** Execute 完成后自动进入，或 `--phase evaluate`

1. `workflow_transition "$task_id" "evaluate"`
2. `evaluator_prepare_all "$task_id"` — 准备 4 个角色的调度上下文
3. **并行启动 4 个评估 Agent:**

   对每个角色 (code_reviewer, qa, pm, designer) 启动独立 Agent:

   ```
   Agent(subagent_type="general-purpose", run_in_background=true)
   prompt: 扮演 {role} 角色，评估任务 {task_id} 的实现。
           读取 dispatch 文件: .kanban/dispatch/{task_id}-{role}.json
           按照角色定义的评分标准评估代码。
           将报告写入: .kanban/reports/{task_id}/iteration-{iter}/{role}_report.json
   ```

   - code_reviewer: 审核 architecture, code_quality, security, test_coverage
   - qa: 验证 test_completeness, boundary_coverage, error_handling, acceptance_criteria
   - pm: 验证 requirement_coverage, user_experience, completeness, acceptance_criteria
   - designer: 评审 api_design, module_structure, extensibility, consistency

4. 等待所有 Agent 完成
5. 收集评分:
   ```bash
   for role in code_reviewer qa pm designer; do
     evaluator_record_score "$task_id" "$role" "$report_dir/${role}_report.json"
   done
   ```
6. `evaluator_collect_scores "$task_id"` — 展示评分
7. `workflow_complete_phase "$task_id"`
8. 进入自迭代判断

#### 自迭代判断

1. `workflow_self_improve_check "$task_id"` — 返回 all_pass / max_reached / hot / full
2. 根据结果:
   - **all_pass** → 进入 user_decision 阶段
   - **max_reached** → 进入 user_decision 阶段，标记达到最大轮次
   - **hot** → `workflow_start_iteration "$task_id" "hot"` → 跳回 Execute 阶段
   - **full** → `workflow_start_iteration "$task_id" "full"` → 跳回 Plan 阶段

#### Phase 4: User Decision

**触发条件:** 评估通过或达到最大迭代轮次

1. `workflow_transition "$task_id" "user_decision"`
2. `kanban_iteration_summary "$task_id"` — 展示迭代摘要
3. 等待用户执行 `/kanban decide`:
   - `approve_and_archive` → 合并 worktree + 归档
   - `restart_from_plan` → 重置到 Plan 阶段
   - `restart_from_execute` → 重置到 Execute 阶段
   - `abort` → 归档任务

#### Phase 5: Archive

1. `workflow_transition "$task_id" "archive"`
2. 如果 worktree 存在，执行合并:
   ```bash
   worktree_merge "$task_id"
   worktree_cleanup "$task_id"
   ```
3. `kanban_archive_task "$task_id"`

### `/kanban decide <task_id> --action <action> [--feedback "..."]`

1. 执行 `kanban_decide "$task_id" --action "$action" --feedback "$feedback"`
2. 根据 action 执行后续:
   - approve_and_archive → 合并 + 归档
   - restart_from_plan → 重新运行从 plan 开始
   - restart_from_execute → 重新运行从 execute 开始
   - abort → 直接归档

### `/kanban recover [<task_id>]`

1. 如果指定 task_id: `recover_task "$task_id"`
2. 如果不指定: `recover_list_interrupted` → 列出所有中断任务
3. 超时检测: `recover_check_timeout "$task_id"`

### `/kanban score <task_id>`

1. `evaluator_collect_scores "$task_id"`

### `/kanban summary <task_id>`

1. `kanban_iteration_summary "$task_id"`

### `/kanban evolve-skills [--confirm]`

1. `self_improve_evolve_skills "$task_id" "$mode"`

---

## Agent 调度规范

Agent 定义在 `.claude/agents/` 目录，使用 Claude Code 原生 Agent 机制。
每个 agent 的 YAML frontmatter 定义了 model、tools、disallowedTools。

### Planner 调度

```
Agent(
  subagent_type="planner",
  mode="bypassPermissions",
  prompt: """
  你是 Planner Agent。任务信息:
  - task_id: {task_id}
  - title: {title}
  - description: {desc}
  - report_dir: {report_dir}
  - iteration: {iter}

  请执行需求分析和任务拆解:
  1. 分析项目现有结构
  2. 编写 {report_dir}/requirements.md
  3. 编写 {report_dir}/task_breakdown.json
  """
)
```

### Executor 调度

```
Agent(
  subagent_type="executor",
  mode="bypassPermissions",
  prompt: """
  你是 Executor Agent。任务信息:
  - task_id: {task_id}
  - title: {title}
  - worktree_path: {wt_path}
  - report_dir: {report_dir}
  - iteration: {iter}

  请执行编码实现:
  1. 读取 {report_dir}/requirements.md
  2. 读取 {report_dir}/task_breakdown.json
  3. 在 {wt_path} 中完成编码
  4. 编写单元测试
  5. 运行测试确认通过
  6. 编写 {report_dir}/execution_summary.md
  7. 编写 {report_dir}/execution_pitfalls.md
  8. 编写 {report_dir}/execution_decisions.md
  """
)
```

### 评估 Agent 调度

4 个评估 Agent 并行启动 (run_in_background=true)，每个使用原生 agent 名称:

```
Agent(
  subagent_type="{role}",        # code-reviewer / qa / pm / designer
  run_in_background=true,
  prompt: """
  你是 {role} Agent。任务信息:
  - task_id: {task_id}
  - worktree_path: {wt_path}
  - report_dir: {report_dir}
  - iteration: {iter}

  请执行 {role} 角色评估:
  1. 读取 dispatch 文件: .kanban/dispatch/{task_id}-{role}.json
  2. 按照角色评分标准评估代码
  3. 将报告写入: {report_dir}/{role}_report.json
  """
)
```

注意: 评估类 Agent 在 `.claude/agents/` 定义中通过 `disallowedTools: [Write, Edit]`
实现工具级只读约束，无需在调度时额外限制。

---

## 错误处理

- Guard 阻止时: 输出 "GUARD BLOCKED: {reason}"，停止当前阶段
- 产物缺失时: 提示 Agent 补全缺失的文件
- Agent 失败时: 记录到 history，标记 task 为 error 状态
- Worktree 冲突时: 提示用户手动解决

## 产物路径规则

```
.kanban/
├── config.json                    # 项目配置
├── workflow.json                  # FSM 定义
├── index.json                     # 看板索引
├── tasks/TASK-NNN.json            # 任务状态
├── reports/TASK-NNN/
│   └── iteration-N/
│       ├── requirements.md        # Plan 产物
│       ├── task_breakdown.json    # Plan 产物
│       ├── execution_summary.md   # Execute 产物
│       ├── execution_pitfalls.md  # Execute 产物
│       ├── execution_decisions.md # Execute 产物
│       ├── code_reviewer_report.json
│       ├── qa_report.json
│       ├── pm_report.json
│       └── designer_report.json
├── dispatch/                      # 评估调度上下文
├── archive/                       # 归档任务
└── worktrees/                     # Worktree 元数据
```

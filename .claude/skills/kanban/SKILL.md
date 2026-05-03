---
name: kanban
description: "多 Agent 看板编排系统 -- 任务创建、FSM 工作流、多角色评估、自迭代、并行调度"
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
/kanban feedback <task_id>                      # 分析归档 inbox 反馈
/kanban dashboard [start|stop|status|restart]   # 启动/停止 Dashboard
/kanban version list                            # 查看版本历史
/kanban version record <version> [--title ...] [--task TASK-NNN]  # 记录版本
```

## 环境设置

每次执行前，source 核心库 (自动加载所有依赖):

```bash
KANBAN_DIR=".kanban"
SKILL_DIR="$(cd "$(dirname "$0")" && pwd)"
source "$SKILL_DIR/lib/kanban.sh"
kanban_init_env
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
   iter=$(jq -r '.iteration // 1' $(task_file "$task_id"))
   mkdir -p $(report_dir "$task_id" "$iter")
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
6. **Plan 质量门禁 (如果 enabled):**
   ```bash
   quality_result=$(guard_check_plan_quality "$task_id" "$report_dir")
   ```
   - 对4个维度评分: 需求清晰度、技术可行性、任务拆解合理性、验收标准完整性
   - 总分 >= pass_threshold (默认 9.0) 通过
   - 不通过时自动重试 Plan (最多 max_rounds 轮，默认 3)
   - 超过 max_rounds 仍不达标 -> 进入 user_decision，提示用户选择
   - 评分记录到 task JSON 的 `plan_quality` 字段
7. `workflow_complete_phase "$task_id"`

#### Phase 2: Execute

**触发条件:** Plan 完成后自动进入，或 `--phase execute`

1. 创建 worktree (幂等):
   ```bash
   worktree_create "$task_id" "$(jq -r '.worktree.branch' $(task_file "$task_id"))"
   ```
2. `workflow_transition "$task_id" "execute"`
3. 准备调度上下文:
   ```bash
   dispatch_file=$(kanban_prepare_dispatch "$task_id")
   ```
4. 读取 Plan 产物 (requirements.md, task_breakdown.json) 中的 subtasks
5. **按 subtask 逐步调度 executor Agent:**
   - 无依赖的 subtask 可并行执行 (不超过 config.scheduler.max_parallel)
   - 有依赖的 subtask 等待前序完成后串行执行
   - 每个 subtask 的执行流程:
     a. `kanban_update_subtask "$task_id" "$subtask_id" "in_progress"`
     b. 调度 **executor Agent**:
        ```
        Agent(subagent_type="executor", mode="bypassPermissions")
        prompt: 你是 Executor Agent。任务信息:
        - task_id: {task_id}
        - subtask: {subtask_id} -- {subtask_title}
        - description: {subtask_description}
        - worktree_path: {wt_path}
        - report_dir: {report_dir}

        请执行此子任务:
        1. 读取 {report_dir}/requirements.md 了解整体需求
        2. 在 {wt_path} 中完成此子任务的编码
        3. 确认文件已写入: {subtask.estimated_files}

        必须产出的文件清单:
        {subtask.estimated_files 列表}
        ```
     c. 检查 estimated_files 是否已生成
     d. 成功 -> `kanban_update_subtask "$task_id" "$subtask_id" "completed"`
     e. 失败 -> `kanban_update_subtask "$task_id" "$subtask_id" "failed"`
   - 缺失文件则重试该 subtask (最多 2 次，每次提供更详细提示)
6. 所有 subtask 完成后，单独调度一个 **报告 Agent**:
   ```
   Agent(subagent_type="executor", mode="bypassPermissions")
   prompt: 为任务 {task_id} 编写执行报告:
   - 读取 worktree 中的所有代码变更
   - 编写 {report_dir}/execution_summary.md (实现了什么、文件清单)
   - 编写 {report_dir}/execution_pitfalls.md (遇到的问题和解决方法)
   - 编写 {report_dir}/execution_decisions.md (技术决策和原因)
   ```
7. 检查产物:
   ```bash
   missing=$(guard_check_artifacts "$task_id" "execute")
   ```
   如果产物不完整，提示 Agent 补全
8. **提交代码到 worktree 的 git 分支:**
   ```bash
   cd "$wt_path"
   git add "{output_dir}/"
   git commit -m "feat: implement {title} ({task_id}, iteration {iter})

   {简要描述本次迭代实现的内容}

   Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
   ```
   - 仅 add `{output_dir}/` 目录，不要 add 其他文件
   - commit message 格式: `feat: {任务标题} ({task_id}, iteration {N})`
   - hot iteration 使用: `fix: {修复摘要} ({task_id}, iteration {N})`
9. `workflow_complete_phase "$task_id"`

#### Phase 3: Evaluate

**触发条件:** Execute 完成后自动进入，或 `--phase evaluate`

1. `workflow_transition "$task_id" "evaluate"`
2. `evaluator_prepare_all "$task_id"` -- 准备 4 个角色的调度上下文
3. **并行启动 4 个评估 Agent:**

   对每个角色 (code_reviewer, qa, pm, designer) 启动独立 Agent:

   ```
   Agent(subagent_type="general-purpose", run_in_background=true)
   prompt: 扮演 {role} 角色，评估任务 {task_id} 的实现。
           读取 dispatch 文件: {dispatch_dir}/{task_id}-{role}.json
           按照角色定义的评分标准评估代码。
           将报告写入: {report_dir}/{role}_report.json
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
6. `evaluator_collect_scores "$task_id"` -- 展示评分
7. `workflow_complete_phase "$task_id"`
8. 进入自迭代判断

#### 自迭代判断

1. `workflow_self_improve_check "$task_id"` -- 返回 all_pass / max_reached / hot / full
2. 根据结果:
   - **all_pass** -> 进入 user_decision 阶段
   - **max_reached** -> 进入 user_decision 阶段，标记达到最大轮次
   - **hot** -> `workflow_start_iteration "$task_id" "hot"` -> 跳回 Execute 阶段
   - **full** -> `workflow_start_iteration "$task_id" "full"` -> 跳回 Plan 阶段

#### Phase 4: User Decision

**触发条件:** 评估通过或达到最大迭代轮次

1. `workflow_transition "$task_id" "user_decision"`
2. `kanban_iteration_summary "$task_id"` -- 展示迭代摘要（评分趋势、扣分项）
3. `kanban_changes_summary "$task_id"` -- 展示变更摘要（提交记录、文件变更、关键改动、产物文件、评估报告链接）
4. 等待用户执行 `/kanban decide`:
   - `approve_and_archive` -> 合并 worktree + 归档
   - `restart_from_plan` -> 重置到 Plan 阶段
   - `restart_from_execute` -> 重置到 Execute 阶段
   - `abort` -> 归档任务

#### Phase 5: Archive

1. `workflow_transition "$task_id" "archive"`
2. **框架自评估 (如果 enabled):**
   ```bash
   framework_self_assess "$task_id"
   ```
   - 读取当前任务的 pitfalls 和 decisions
   - 检查框架规则完整性、agent 能力覆盖、shell 函数质量
   - 输出评估报告到 report_dir/framework_assessment.json
   - 评估不阻塞归档
3. **在 worktree 中提交最新代码 (如有未提交变更):**
   ```bash
   cd "$wt_path"
   if [ -n "$(git status --porcelain)" ]; then
     git add "{output_dir}/"
     git commit -m "fix: final fixes before merge ({task_id})"
   fi
   ```
4. 如果 worktree 存在，执行合并:
   ```bash
   worktree_merge "$task_id"
   worktree_cleanup "$task_id"
   ```
5. **如果 worktree 不存在 (兜底逻辑):**
   - 检查主目录是否有未提交变更
   - 如果有，创建 fixup commit: `git commit -m "fixup: {task_id} changes (worktree unavailable)"`
   - 记录到 task history
6. `kanban_archive_task "$task_id"`
   - 将整个 `tasks/{task_id}/` 目录移动到 `archive/{task_id}/`

### `/kanban decide <task_id> --action <action> [--feedback "..."]`

1. 执行 `kanban_decide "$task_id" --action "$action" --feedback "$feedback"`
2. 根据 action 执行后续:
   - approve_and_archive -> 合并 + 归档
   - restart_from_plan -> 重新运行从 plan 开始
   - restart_from_execute -> 重新运行从 execute 开始
   - abort -> 直接归档

### `/kanban recover [<task_id>]`

1. 如果指定 task_id: `recover_task "$task_id"`
2. 如果不指定: `recover_list_interrupted` -> 列出所有中断任务
3. 超时检测: `recover_check_timeout "$task_id"`

### `/kanban score <task_id>`

1. `evaluator_collect_scores "$task_id"`

### `/kanban summary <task_id>`

1. `kanban_iteration_summary "$task_id"`

### `/kanban evolve-skills [--confirm]`

1. `self_improve_evolve_skills "$task_id" "$mode"`

### `/kanban feedback <task_id>`

分析归档 inbox 中的用户反馈。

1. `kanban_read_pending_feedback "$task_id"` -- 读取待处理反馈
2. 如果无待处理项，提示 "无待处理反馈" 并退出
3. 启动 **planner Agent** 分析每条反馈:
   ```
   Agent(subagent_type="planner", mode="bypassPermissions")
   prompt: 你是反馈分析 Agent。任务信息:
   - task_id: {task_id}
   - title: {title}
   - feedbacks: {待处理反馈列表}

   请分析每条反馈:
   1. 分类为: 需求 / 问题 / 优化建议 / 其他
   2. 给出处理建议:
      - 需求 -> 追加到 requirements.md 的功能需求
      - 问题 -> 作为新 subtask 加入 task_breakdown.json
      - 优化建议 -> 记录到 execution_decisions.md
      - 其他 -> 仅归档记录
   3. 输出 JSON 格式的分析结果到 {report_dir}/feedback_analysis.json
   ```
4. 展示分析结果，等待用户确认
5. 确认后对每条反馈调用 `kanban_write_archived_feedback` 归档
6. 根据分类执行后续操作:
   - 需求类 -> 追加到当前 iteration 的 `requirements.md` 末尾
   - 问题类 -> 提示用户可运行 `/kanban run {task_id} --phase execute` 处理

### `/kanban dashboard [start|stop|status|restart]`

1. 解析子命令（默认 start）
2. 执行 `kanban_dashboard "$action"`
3. start: 启动 Dashboard 服务器并打开浏览器
4. stop: 停止 Dashboard 服务器
5. status: 显示 Dashboard 运行状态

默认端口: 3000 (可在 config.json dashboard.port 中配置)
Dashboard 路径: .kanban/dashboard/

### `/kanban version list`

1. 执行 `kanban_version_list`

### `/kanban version record <version> [--title "..."] [--task TASK-NNN]`

1. 执行 `kanban_version_record "$version" --title "$title" --task "$task_id"`
2. 自动生成版本记录文件 `.kanban/versions/v{version}.md`
3. 更新 `.kanban/versions/CHANGELOG.md` 索引
4. 更新 `.kanban/config.json` 中的 `version` 字段

---

## Agent 调度规范

Agent 定义在 `.claude/agents/` 目录，使用 Claude Code 原生 Agent 机制。
每个 agent 的 YAML frontmatter 定义了 model、tools、disallowedTools。

### 项目结构约定

`.kanban/config.json` 中的 `output_dir` 字段定义产出代码的根目录名。
- 游戏项目: `"output_dir": "games"` -> 代码放在 `games/<task-name>/`
- 脚本项目: `"output_dir": "scripts"` -> 代码放在 `scripts/<task-name>/`
- 默认值: `"src"`（未配置时）

dispatch JSON 自动注入 `output_dir`，agent 调度时必须传入。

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
  - output_dir: {output_dir}

  项目结构约定:
  - 代码必须放在 {output_dir}/<task-name>/ 目录下
  - <task-name> 使用英文小写短横线命名
  - 先用 ls {output_dir}/ 检查现有内容避免目录名冲突

  请执行需求分析和任务拆解:
  1. 分析项目现有结构（检查 {output_dir}/ 目录）
  2. 确定 task-name 并在 requirements.md 中明确指定目标路径
  3. 编写 {report_dir}/requirements.md
  4. 编写 {report_dir}/task_breakdown.json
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
  - output_dir: {output_dir}
  - code_path: {wt_path}/{output_dir}/{task-name}/
  - report_dir: {report_dir}
  - iteration: {iter}

  项目结构约定（强制）:
  - 所有代码必须放在 {output_dir}/{task-name}/ 目录下
  - 禁止将代码放在 worktree 根目录或其他位置

  请执行编码实现:
  1. 读取 {report_dir}/requirements.md
  2. 读取 {report_dir}/task_breakdown.json
  3. 在 {output_dir}/{task-name}/ 中完成编码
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
  1. 读取 dispatch 文件: {dispatch_dir}/{task_id}-{role}.json
  2. 按照角色评分标准评估代码
  3. 将报告写入: {report_dir}/{role}_report.json
  """
)
```

注意: 评估类 Agent 在 `.claude/agents/` 定义中通过 `disallowedTools: [Write, Edit]`
实现工具级只读约束，无需在调度时额外限制。

---

## 路径 Helper 函数

框架提供统一的路径 helper 函数，所有路径引用应通过这些函数获取:

```bash
task_dir(task_id)          # 任务目录: .kanban/tasks/TASK-NNN/
task_file(task_id)         # 任务 JSON: .kanban/tasks/TASK-NNN/task.json
report_dir(task_id, iter)  # 迭代产物目录: .kanban/tasks/TASK-NNN/iteration-N/
dispatch_dir(task_id)      # Dispatch 目录: .kanban/tasks/TASK-NNN/dispatch/
inbox_file(task_id)        # Inbox 文件: .kanban/tasks/TASK-NNN/inbox.md
archive_dir(task_id)       # 归档目录: .kanban/archive/TASK-NNN/
archive_task_file(task_id) # 归档 JSON: .kanban/archive/TASK-NNN/task.json
is_new_layout(task_id)     # 检查是否使用新目录结构 (0=新, 1=旧)
```

所有 helper 函数自动兼容新旧两种目录格式，优先检测新格式。

---

## 错误处理

- Guard 阻止时: 输出 "GUARD BLOCKED: {reason}"，停止当前阶段
- 产物缺失时: 提示 Agent 补全缺失的文件
- Agent 失败时: 记录到 history，标记 task 为 error 状态
- Worktree 冲突时: 提示用户手动解决

## 产物路径规则

内聚目录结构 (当前版本):

```
.kanban/
  config.json                    # 项目配置
  workflow.json                  # FSM 定义
  index.json                     # 看板索引
  tasks/TASK-NNN/
    task.json                    # 任务状态
    inbox.md                     # 用户反馈入口
    dispatch/
      TASK-NNN-execute.json      # Executor 调度上下文
      TASK-NNN-code_reviewer.json
      TASK-NNN-qa.json
      TASK-NNN-pm.json
      TASK-NNN-designer.json
    iteration-1/
      requirements.md            # Plan 产物
      task_breakdown.json        # Plan 产物
      execution_summary.md       # Execute 产物
      execution_pitfalls.md      # Execute 产物
      execution_decisions.md     # Execute 产物
      framework_assessment.json  # 框架自评估产物
      code_reviewer_report.json
      qa_report.json
      pm_report.json
      designer_report.json
  archive/TASK-NNN/
    task.json                    # 归档后的任务 JSON
    inbox.md
    iteration-1/
      ...
```

旧版目录结构兼容:
- 旧格式: `tasks/TASK-NNN.json`, `reports/TASK-NNN/`, `dispatch/`
- 框架自动检测并兼容旧格式，`kanban_init_env` 自动执行迁移

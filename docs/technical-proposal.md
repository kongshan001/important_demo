# 技术实现方案 (v4 — 修订版)

> 基于开源项目调研结果，针对 inbox.md 需求的推荐技术方案
> 修订日期: 2026-05-02 | 基于 proposal-review-v3.md 独立审核意见修订
> **本文档分两部分: Part A (MVP方案) + Part B (V2演进路线图)**

---

## 一、方案概览

```
┌─────────────────────────────────────────────────────────────┐
│                多Agent看板编排系统                              │
│              (Claude Code Skill / MCP Plugin)                 │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                   │
│  │ 看板层    │  │ 流程引擎  │  │ Agent层   │                   │
│  │ Kanban   │  │ Workflow  │  │ Adapter  │                   │
│  │          │  │ Engine    │  │          │                   │
│  │ - 任务CRUD│  │ - FSM状态机│  │ ┌──────┐│                   │
│  │ - 状态追踪│  │ - 阶段守卫 │  │ │CC适配││ ← Claude Code     │
│  │ - 分配调度│  │ - 约束检查 │  │ │OC适配││ ← OpenCode        │
│  │ - 进度展示│  │ - 循环控制 │  │ │HA适配││ ← hermes-agent    │
│  └──────────┘  └──────────┘  │ └──────┘│                   │
│                               │          │                   │
│                               │ Agent角色 │                   │
│                               │ - 规划   │                   │
│                               │ - 执行   │                   │
│                               │ - 评估   │                   │
│                               │ - 归档   │                   │
│                               └──────────┘                   │
│                                                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                   │
│  │ Git隔离层 │  │ 评估层    │  │ 持久化层  │                   │
│  │ Worktree  │  │ Evaluator│  │ Storage  │                   │
│  │ Manager   │  │          │  │          │                   │
│  │           │  │ - 代码审核│  │ - tasks/ │                   │
│  │ - worktree│  │ - QA测试  │  │   TASK-*.│                   │
│  │   创建/销毁│  │ - 需求验收│  │   json   │                   │
│  │ - 分支管理│  │ - 交互评审│  │ - reports│                   │
│  │ - 合并策略│  │ - 评分系统│  │ - progress│                  │
│  │           │  │ - 防作弊  │  │ - skills │                   │
│  └──────────┘  └──────────┘  └──────────┘                   │
│                                                               │
│  ┌────────────────────────────────────────────────────┐      │
│  │               接口层 (Interface)                     │      │
│  │  - Skill 层 (.claude/skills/kanban/SKILL.md)         │      │
│  │  - MCP Server → 标准协议，跨引擎通用接口             │      │
│  │  - CLI 工具 → 编译产物，Skill通过Bash调用           │      │
│  │  - 文件系统 (Markdown + JSON) → 状态持久化           │      │
│  └────────────────────────────────────────────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

---

## 二、技术选型

| 组件 | MVP 方案 | V2 演进 | 理由 |
|------|---------|--------|------|
| **运行框架** | Claude Code Skill (.claude/skills/kanban/) + Bash | + MCP Server | inbox.md 要求"插件方式安装到 Claude Code" |
| **核心逻辑** | .claude/skills/kanban/ + Bash + jq | TypeScript CLI | MVP最短路径；V2需要更强状态管理时引入编译链 |
| **流程引擎** | Bash/JSON 实现的 FSM | TypeScript FSM | 现有框架无满足需求的流程强制约束 |
| **Git隔离** | 集成 agent-worktree + 原生git回退 | 同上 | 已成熟；增加容错回退 |
| **Agent执行** | Claude Code SubAgent (MVP唯一引擎) | Agent Adapter 抽象层 | MVP先支持CC；V2再抽象多引擎 |
| **状态持久化** | 文件系统 (每任务独立JSON) | 同上 | 零依赖，无并发问题，与 git 天然集成 |
| **评分系统** | 纯客观指标 (MVP) | + LLM主观评分 | 避免冷启动和自我放水问题 |
| **并行调度** | 文件锁 + 信号量 (Bash) | 任务队列 | MVP轻量并行；V2完善调度 |

---

## 三、核心模块设计

### 3.1 Agent 引擎 — MVP方案 [修订 H-01/M-05/M-06]

**MVP 策略: 只支持 Claude Code，V2 再引入多引擎抽象**

inbox.md 要求支持多种Agent引擎，但MVP先以Claude Code作为唯一引擎验证核心流程。V2阶段再引入Adapter抽象层支持多引擎。

**MVP (Part A):** 所有Agent角色直接使用 Claude Code SubAgent，通过 Skill 内 Agent tool 调度。

**V2 (Part B):** 引入 AgentAdapter 抽象层:

```
┌──────────────────────────────┐
│      AgentAdapter (接口)      │
│  execute(task) → Result      │
│  isAvailable() → boolean     │
└──────────┬───────────────────┘
           │
    ┌──────┼──────────┬──────────────┐
    ▼      ▼          ▼              ▼
┌───────┐ ┌──────┐ ┌───────┐ ┌──────────┐
│ CC    │ │ OC   │ │ HA    │ │ Mock     │
│ Adapter│ │Adapter│ │Adapter│ │ Adapter  │
└───────┘ └──────┘ └───────┘ └──────────┘
```

**MVP 多引擎降级决策 [修订 N-06]:**

inbox.md 第 5 条要求"支持派发任务给 claude code、opencode、hermes-agent 等"。方案将多引擎支持推迟到 V2，权衡理由:

| 因素 | 分析 |
|------|------|
| **需求定位** | inbox.md 将此需求与"MVP不要求GUI"同列，但工程上多引擎是架构扩展而非核心流程 |
| **MVP 目标** | 验证 Plan→Execute→Evaluate→自迭代 的完整闭环，单一引擎足以验证 |
| **风险控制** | 先验证 Claude Code 集成可行，再扩展其他引擎，避免同时调试多个适配器 |
| **接口预留** | MVP 阶段在 config.json 中保留 `engine` 字段，task JSON 中保留 `engine` 字段，为 V2 扩展提供接口占位 |

**V2 扩展路径:** task JSON 的 `engine` 字段 + config.json 的 `engine` 配置 → Agent Adapter 接口 → 各引擎 Adapter 实现。MVP 只实现 ClaudeCodeAdapter 逻辑（硬编码在 Skill 中，不抽取为独立类）。

**引擎可用性检查 [M-05]:**

```bash
# 系统初始化时检查引擎
check_engine() {
  local engine="$1"
  case "$engine" in
    claude-code) which claude >/dev/null 2>&1 || { echo "ERROR: claude CLI not installed"; exit 1; } ;;
    open-code)   which opencode >/dev/null 2>&1 || echo "WARN: opencode not available" ;;
    hermes)      which hermes >/dev/null 2>&1 || echo "WARN: hermes not available" ;;
  esac
}

# config.json 最小配置 (只装了 Claude Code 也能跑)
{
  "engine": {
    "default": "claude-code"
  }
}
```

引擎不可用时任务直接报错，不卡住。

---

### 3.2 MVP调用链 — 纯Skill方案 [修订 H-01/M-06]

**MVP 不引入 TypeScript 编译链**，所有逻辑在 SKILL.md + Bash 中完成:

```
┌─────────────────────────────────────────────┐
│  .claude/skills/kanban/SKILL.md (入口)        │
│  /kanban create | status | approve | run     │
│  ↓ 解析命令 → source ../lib/*.sh             │
├─────────────────────────────────────────────┤
│  Bash 脚本层 (lib/)                           │
│  - jq 读写 .kanban/tasks/*.json              │
│  - wt 命令管理 worktree                       │
│  - 文件存在性检查 (Guard)                     │
│  ↓ 触发 Agent 执行                           │
├─────────────────────────────────────────────┤
│  Claude Code 原生 Agent (subagent_type)      │
│  - planner / executor / code-reviewer / qa   │
│  - 各 Agent 有独立工具权限、模型、上下文      │
│  - agents/*.md 使用 frontmatter 定义          │
│  ↓ 操作文件系统                              │
├─────────────────────────────────────────────┤
│  文件系统 (项目根/.kanban/)                    │
│  tasks/TASK-001.json (每任务独立)             │
│  workflow.json (流程模板)                     │
│  config.json (项目配置)                       │
└─────────────────────────────────────────────┘
```

**SKILL.md 核心逻辑:**

```markdown
## Kanban Skill

命令列表:
- /kanban create <title>       → 创建任务JSON + worktree
- /kanban run <task-id>        → 启动 FSM 流程 (Plan→Execute→Evaluate→...)
- /kanban status               → 读取 index.json 展示看板
- /kanban approve <task-id>    → 用户验收通过，合并到主干
- /kanban recover <task-id>    → 从崩溃断点恢复
- /kanban archive <task-id>    → 手动归档

FSM 流程由 Skill 条件逻辑驱动:
  1. 读取 task JSON 获取 phase_lock
  2. 执行当前阶段 (调用对应Agent)
  3. Guard 检查产物完整性
  4. 更新 phase_lock → 进入下一阶段
  5. 循环直到完成或需用户决策
```

---

### 3.3 看板系统 (Kanban)

**文件结构:**

```
.kanban/
├── config.json                # 项目级配置
├── workflow.json              # 流程模板
├── index.json                 # 任务索引 (仅ID列表和状态摘要)
├── tasks/
│   ├── TASK-001.json          # 单个任务完整定义与状态 [修订 F-03]
│   └── TASK-002.json          # 每任务独立文件，避免并发冲突
├── agents/
│   ├── planner.md
│   ├── executor.md
│   ├── code-reviewer.md
│   ├── qa.md
│   ├── pm.md
│   └── designer.md
├── reports/
│   └── TASK-001/
│       ├── iteration-1/
│       │   ├── requirements.md
│       │   ├── task_breakdown.json     # 结构化，支持持续更新 [修订 P-02]
│       │   ├── execution_summary.md      # Execute阶段: 总体总结 [修订 N-02]
│       │   ├── execution_pitfalls.md     # Execute阶段: 踩坑经验
│       │   ├── execution_decisions.md    # Execute阶段: 关键技术决策
│       │   ├── code_review.md
│       │   ├── qa_report.md
│       │   ├── pm_report.md
│       │   └── design_report.md
│       └── iteration-2/
├── skills/                    # Skills迭代产物 [修订 P-03]
│   └── evolved/
│       ├── improved-planner.md
│       └── improved-executor.md
└── archive/                   # 已完成任务归档
```

**index.json (轻量索引):**

```json
{
  "project": "project-name",
  "trunk": "main",
  "tasks": [
    { "id": "TASK-001", "status": "executing", "phase": "execute", "iteration": 2 },
    { "id": "TASK-002", "status": "pending", "phase": null, "iteration": 0 }
  ]
}
```

**tasks/TASK-001.json (完整任务状态):**

```json
{
  "id": "TASK-001",
  "title": "实现用户登录功能",
  "description": "基于OAuth2实现用户登录...",
  "engine": "claude-code",
  "status": "executing",
  "phase": "execute",
  "phase_lock": "execute",
  "assignee": "executor-1",
  "worktree": {
    "branch": "feature/TASK-001-login",
    "path": "~/.agent-worktree/workspaces/project/feature-TASK-001-login",
    "base": "main"
  },
  "iteration": 2,
  "max_iterations": 6,
  "token_budget": 500000,
  "token_used": 120000,
  "scores": {
    "code_review": {
      "score": 8.5, "passed": false,
      "report": "reports/TASK-001/iteration-2/code_review.md",
      "improvements": ["补充错误处理", "减少圈复杂度"],
      "risks": ["未处理OAuth token过期场景"]
    },
    "qa": {
      "score": 9.2, "passed": true,
      "report": "reports/TASK-001/iteration-2/qa_report.md",
      "improvements": [],
      "risks": []
    },
    "pm": { "score": 9.0, "passed": true, "report": "...", "improvements": [], "risks": [] },
    "design": null
  },
  "task_breakdown": {
    "file": "reports/TASK-001/iteration-2/task_breakdown.json",
    "subtasks": [
      { "id": "s1", "title": "创建登录页面", "status": "done" },
      { "id": "s2", "title": "接入OAuth", "status": "in_progress" },
      { "id": "s3", "title": "编写测试", "status": "pending" }
    ]
  },
  "history": [
    { "phase": "plan", "iteration": 1, "entered_at": "...", "exited_at": "..." },
    { "phase": "execute", "iteration": 1, "entered_at": "...", "exited_at": "..." },
    { "phase": "evaluate", "iteration": 1, "entered_at": "...", "exited_at": "..." },
    { "phase": "plan", "iteration": 2, "entered_at": "...", "exited_at": "..." }
  ],
  "created_at": "2026-05-02T10:00:00Z",
  "updated_at": "2026-05-02T14:30:00Z"
}
```

**并发安全保障 [修订 F-03]:**

- 每个任务独立文件 `tasks/TASK-001.json`，Agent只写自己的任务文件
- `index.json` 由编排器串行更新，不并发写入
- Agent间通过 `SendMessage` 通信，不直接操作其他任务文件

---

### 3.4 流程引擎 (Workflow FSM)

**状态机设计:**

```
                    ┌──────────────────────────────────┐
                    │           用户决策                  │
                    └─────┬──────────────┬──────────────┘
                          │              │
                    通过  │              │ 不通过
                          ▼              ▼
                    ┌──────────┐   回到 Plan/Execute
                    │  归档     │       (用户选择)
                    │ Archive  │
                    └──────────┘
                         ▲
                         │ 全部角色通过
            ┌────────────┤
            │            │
    ┌───────┴────┐  ┌────┴─────┐
    │   Eval     │  │ 自迭代    │
    │   评估阶段  │──│ 判断      │
    │            │  │          │
    └──────┬─────┘  └──┬──┬────┘
           │           │  │
           │     hot   │  │ full
           │     迭代   │  │ 迭代
           │           │  │
           │           ▼  ▼
    ┌──────┴─────┐  ┌──────────┐
    │  Execute   │  │   Plan   │
    │  执行阶段   │  │  规划阶段 │
    │            │──│          │
    └────────────┘  └──────────┘
```

**迭代策略 [修订 F-05]:**

| 策略 | 触发条件 | 行为 | Worktree |
|------|---------|------|----------|
| **热迭代** | 仅评分未达标的局部问题 | 跳回 Execute，保留现有代码，针对性修复 | 复用，不重建 |
| **全量迭代** | 架构/设计层面的根本问题 | 回到 Plan，重新规划 | 复用，但可能大幅重写 |

自迭代判断逻辑:
```
IF 所有评估角色通过 → 进入用户决策
ELSE IF iteration < max_iterations (6):
    默认: 回到 Plan (与inbox.md "重新从3.1阶段开始"一致)
    热迭代 (需满足前置条件):
      - 上一轮 Plan 产物 (requirements.md, task_breakdown.json) 仍然有效
      - 问题仅是代码质量/测试不足，无架构/需求变更
      → Guard 检查: Plan 产物仍存在且未过期 → 允许跳到 Execute
      → 否则强制从 Plan 开始
ELSE (达到最大轮次) → 进入用户决策
```

**流程模板配置 (workflow.json):**

```json
{
  "phases": [
    {
      "id": "plan",
      "name": "规划阶段",
      "required_artifacts": ["requirements.md", "task_breakdown.json"],
      "required_checks": ["worktree_exists", "framework_check"],
      "exit_condition": "all_artifacts_present AND all_checks_pass"
    },
    {
      "id": "execute",
      "name": "执行阶段",
      "required_artifacts": ["source_code_committed", "execution_summary.md", "execution_pitfalls.md", "execution_decisions.md"],
      "required_checks": ["tests_run"],
      "exit_condition": "all_artifacts_present AND all_checks_pass"
    },
    {
      "id": "evaluate",
      "name": "评估阶段",
      "roles": ["code_reviewer", "qa", "pm", "designer"],
      "pass_threshold": 9.0,
      "report_required_fields": ["score", "improvements", "risks"],
      "exit_condition": "all_roles_scored"
    },
    {
      "id": "archive",
      "name": "归档阶段",
      "required_artifacts": ["archive_summary.md", "skills_evolved"],
      "exit_condition": "all_artifacts_present"
    }
  ],
  "self_improve": {
    "max_iterations": 6,
    "exit_all_pass": true,
    "default_restart_from": "plan",
    "hot_iteration": {
      "trigger": "score >= 7.0 AND no_architecture_issues AND plan_artifacts_still_valid",
      "restart_from": "execute",
      "guard_check": "previous_plan_artifacts_exist_and_not_expired"
    },
    "full_iteration": {
      "trigger": "DEFAULT (所有其他情况)",
      "restart_from": "plan"
    }
  },
  "user_decision": {
    "trigger": "all_pass OR max_iterations_reached",
    "options": ["approve_and_archive", "restart_from_plan", "restart_from_execute", "abort"],
    "interaction": {
      "command": "/kanban decide",
      "format": "/kanban decide TASK-001 --action <approve_and_archive|restart_from_plan|restart_from_execute|abort> [--feedback \"用户的反馈意见\"]",
      "summary_template": "iteration_summary"
    }
  }
}
```

**框架检测实现 [修订 P-04]:**

```bash
# required_checks 中 framework_check 的实现
check_framework() {
  local project_type=$(detect_project_type)  # npm/pip/go/etc.

  case $project_type in
    npm)
      # 静态检查框架
      [ -f "eslint.config.js" ] || [ -f ".eslintrc.json" ] || echo "MISSING: eslint"
      # 单元测试框架
      [ -f "jest.config.js" ] || [ -f "vitest.config.ts" ] || echo "MISSING: test_framework"
      ;;
    pip)
      [ -f "pyproject.toml" ] && grep -q "ruff" pyproject.toml || echo "MISSING: linter"
      [ -f "pyproject.toml" ] && grep -q "pytest" pyproject.toml || echo "MISSING: test_framework"
      ;;
    *)
      echo "UNKNOWN: unsupported project type"
      ;;
  esac
}
```

---

### 3.5 流程强制约束 (Guard)

三层约束机制，核心创新点:

| 约束层 | 实现方式 | 防护目标 |
|--------|---------|---------|
| **Artifact Guard** | 每阶段退出前检查必需文件存在且非空 | 防止跳过产出 |
| **Phase Gate** | `phase_lock` 字段记录当前阶段，写入 task JSON | 防止阶段跳跃 |
| **Score Validator** | 评估阶段必须所有角色给出评分+改善建议+风险点 | 防止评估走形式 |

**Guard 完整实现:**

```typescript
class PhaseGuard {
  canTransition(task: Task, from: Phase, to: Phase): GuardResult {
    // 1. 阶段顺序合法性
    if (!this.isValidTransition(from, to)) {
      return { pass: false, reason: `Invalid transition: ${from} → ${to}` };
    }

    // 2. 必需产物检查
    const missing = this.checkArtifacts(task, from);
    if (missing.length > 0) {
      return { pass: false, reason: `Missing artifacts: ${missing.join(", ")}` };
    }

    // 3. 必需检查项
    const failed = this.runChecks(task, from);
    if (failed.length > 0) {
      return { pass: false, reason: `Failed checks: ${failed.join(", ")}` };
    }

    // 4. 评估阶段特殊检查
    if (from === "evaluate") {
      const result = this.validateEvaluation(task);
      if (!result.pass) return result;
    }

    return { pass: true };
  }

  private validateEvaluation(task: Task): GuardResult {
    for (const [role, score] of Object.entries(task.scores)) {
      if (score === null) {
        return { pass: false, reason: `Role ${role} has not scored` };
      }
      // 报告必须包含改善建议和风险点 [审核建议]
      const report = readReport(score.report);
      if (!report.improvements || !report.risks) {
        return { pass: false, reason: `${role} report missing improvements/risks` };
      }
    }
    return { pass: true };
  }

  // 合法转换定义
  private isValidTransition(from: Phase, to: Phase): boolean {
    const valid: Record<string, string[]> = {
      plan:      ["execute"],
      execute:   ["evaluate"],
      evaluate:  ["plan", "execute", "archive", "user_decision"],
      user_decision: ["archive", "plan", "execute"],
      archive:   [] // 终态
    };
    return valid[from]?.includes(to) ?? false;
  }
}
```

**Guard Bash 实现 (MVP 版本) [修订 N-03]:**

```bash
# guard.sh — MVP 流程约束检查 (纯 Bash + jq)

# 合法阶段转换表
declare -A VALID_TRANSITIONS
VALID_TRANSITIONS[plan]="execute"
VALID_TRANSITIONS[execute]="evaluate"
VALID_TRANSITIONS[evaluate]="plan execute archive user_decision"
VALID_TRANSITIONS[user_decision]="archive plan execute"
VALID_TRANSITIONS[archive]=""

# 主入口: 检查任务是否可从 from 阶段转到 to 阶段
guard_check() {
  local task_id="$1" from="$2" to="$3"
  local task_file=".kanban/tasks/${task_id}.json"

  # 1. 阶段顺序合法性
  local allowed="${VALID_TRANSITIONS[$from]}"
  if [[ ! " $allowed " == *" $to "* ]]; then
    echo "FAIL:invalid_transition:${from}->${to}"
    return 1
  fi

  # 2. phase_lock 一致性: task JSON 中记录的阶段必须与请求的 from 一致
  local lock=$(jq -r '.phase_lock // ""' "$task_file")
  if [ "$lock" != "$from" ]; then
    echo "FAIL:phase_lock_mismatch:expected=${lock},got=${from}"
    return 1
  fi

  # 3. 必需产物检查 (Artifact Guard)
  local missing=$(guard_check_artifacts "$task_id" "$from")
  if [ -n "$missing" ]; then
    echo "FAIL:missing_artifacts:${missing}"
    return 1
  fi

  # 4. 评估阶段特殊检查: 全部角色已评分 + 报告含角色特有字段
  if [ "$from" = "evaluate" ]; then
    local eval_result=$(guard_check_evaluation "$task_id")
    if [ "$eval_result" != "PASS" ]; then
      echo "FAIL:evaluation:${eval_result}"
      return 1
    fi
  fi

  echo "PASS"
  return 0
}

# 产物存在性检查
guard_check_artifacts() {
  local task_id="$1" phase="$2"
  local report_dir=".kanban/reports/${task_id}/iteration-$(jq -r '.iteration // 1' ".kanban/tasks/${task_id}.json")"
  local missing=""

  case "$phase" in
    plan)
      [ ! -f "${report_dir}/requirements.md" ] && missing="${missing} requirements.md"
      [ ! -f "${report_dir}/task_breakdown.json" ] && missing="${missing} task_breakdown.json"
      ;;
    execute)
      [ ! -f "${report_dir}/execution_summary.md" ] && missing="${missing} execution_summary.md"
      [ ! -f "${report_dir}/execution_pitfalls.md" ] && missing="${missing} execution_pitfalls.md"
      [ ! -f "${report_dir}/execution_decisions.md" ] && missing="${missing} execution_decisions.md"
      ;;
    evaluate)
      # 各角色报告存在性
      for role in code_reviewer qa pm designer; do
        [ ! -f "${report_dir}/${role}_report.json" ] && missing="${missing} ${role}_report.json"
      done
      ;;
  esac
  echo "$missing" | xargs  # trim
}

# 评估阶段检查: 评分 + 报告字段完整性
guard_check_evaluation() {
  local task_id="$1"
  local report_dir=".kanban/reports/${task_id}/iteration-$(jq -r '.iteration // 1' ".kanban/tasks/${task_id}.json")"

  for role in code_reviewer qa pm designer; do
    local report="${report_dir}/${role}_report.json"
    [ ! -f "$report" ] && echo "missing_report:${role}" && return

    # 评分必须存在且 ≥ 0
    local score=$(jq -r '.score // -1' "$report")
    [ "$score" = "null" ] && echo "no_score:${role}" && return

    # 通用字段: improvements + risks
    local has_improvements=$(jq '.improvements | length' "$report")
    local has_risks=$(jq '.risks | length' "$report")
    [ "$has_improvements" = "0" ] && echo "no_improvements:${role}" && return
    [ "$has_risks" = "0" ] && echo "no_risks:${role}" && return

    # 角色特有字段检查
    case "$role" in
      code_reviewer)
        jq -e '.architecture_issues' "$report" > /dev/null 2>&1 || { echo "missing_role_field:architecture_issues:${role}"; return; }
        ;;
      qa)
        jq -e '.missing_tests' "$report" > /dev/null 2>&1 || { echo "missing_role_field:missing_tests:${role}"; return; }
        ;;
      pm)
        jq -e '.extended_requirements' "$report" > /dev/null 2>&1 || { echo "missing_role_field:extended_requirements:${role}"; return; }
        ;;
      designer)
        jq -e '.visual_score' "$report" > /dev/null 2>&1 || { echo "missing_role_field:visual_score:${role}"; return; }
        jq -e '.interaction_score' "$report" > /dev/null 2>&1 || { echo "missing_role_field:interaction_score:${role}"; return; }
        ;;
    esac
  done
  echo "PASS"
}
```

> **说明:** TypeScript 版本保留作为 Part B (V2) 的参考设计。MVP 阶段使用上述 Bash 实现。

**问题:** 执行Agent和评估Agent使用同一LLM，评估可能对"自己人"宽容。

**四层防御:**

| 层级 | 机制 | 说明 |
|------|------|------|
| **1. 交叉评估** | Agent A 的代码由不同 session 的 Agent B 审核 | 避免自我评价 |
| **2. 客观指标为主** | MVP 阶段客观指标占比 ≥50% | 减少 LLM 主观偏差 |
| **3. 分离 prompt** | 执行和评估使用完全不同风格的 system prompt | 评估 prompt 强调"严格审核、挑毛病" |
| **4. 模型差异 (可选)** | 评估使用更强的模型 (Opus 审核 Sonnet 代码) | 提升审核质量 |

**MVP 评分策略 (修订 A-03):**

```
MVP 阶段: 纯客观指标
  └── 代码审核: lint通过率(30%) + 测试覆盖率(30%) + 编译通过(20%) + 文件结构规范(20%)
  └── QA: 测试通过率(50%) + 覆盖率(30%) + 集成测试通过(20%)

V2 阶段: 客观(50%) + LLM主观(50%)
V3 阶段: 权重可配置，支持自适应校准
```

**评估报告模板 — 按角色差异化 [修订 M-02]:**

各评估角色的报告模板包含通用字段 + 角色特有字段:

```markdown
# 通用字段 (所有角色必须):
- 评分: {score}/10
- 审核内容
- 发现的问题
- 改善建议 (必填)
- 风险点 (必填)
- 质量评估分数构成
```

**各角色特有字段:**

| 角色 | 特有必填字段 | 对应 inbox.md 需求 |
|------|------------|-------------------|
| **程序组长 (code_reviewer)** | `architecture_issues` 架构问题清单、`code_style_violations` 规范违规清单 | 3.3.1 代码审核、架构审核、代码规范审核 |
| **QA** | `missing_tests` 待补充的单元/集成测试清单、`test_coverage` 覆盖率详情 | 3.3.2 "待程序补充的单元测试或集成测试" |
| **产品经理 (pm)** | `extended_requirements` 扩展需求补充、`requirement_coverage` 需求点覆盖率 | 3.3.3 "改善建议、扩展需求补充" |
| **美术/交互 (designer)** | `visual_score` 美观度评分、`interaction_score` 交互流畅度评分、`consistency_score` 一致性评分 | 3.3.4 "美观度和交互质量评估分数" |

**报告文件命名 [修订 M-03]:**

```
reports/TASK-001/iteration-1/
├── requirements.md              # Plan 阶段: 需求文档
├── task_breakdown.json          # Plan 阶段: 任务拆解
├── execution_summary.md         # Execute 阶段: 总体总结
├── execution_pitfalls.md        # Execute 阶段: 踩坑经验
├── execution_decisions.md       # Execute 阶段: 关键技术决策
├── code_review.md               # Evaluate 阶段: 程序组长报告
├── qa_report.md                 # Evaluate 阶段: QA报告
├── pm_report.md                 # Evaluate 阶段: 产品经理报告
└── design_report.md             # Evaluate 阶段: 美术/交互报告 (如适用)
```

inbox.md 3.2.2 要求"每次执行都需要拆分不同的md文档来记录"，因此 Execute 阶段产出 3 个独立复盘文档，而非单一的 self_review.md。

---

### 3.7 任务拆解持续更新 [修订 P-02]

inbox.md 要求"任务拆解文档并**持续更新**拆解子任务的进度状态"。

**实现:** `task_breakdown.json` 结构化文件，替代纯 markdown:

```json
{
  "task_id": "TASK-001",
  "iteration": 2,
  "last_updated": "2026-05-02T14:30:00Z",
  "subtasks": [
    {
      "id": "s1",
      "title": "创建登录页面UI",
      "status": "done",
      "completed_at": "2026-05-02T11:00:00Z",
      "notes": "使用OAuth2组件库"
    },
    {
      "id": "s2",
      "title": "接入OAuth认证流程",
      "status": "in_progress",
      "completed_at": null,
      "notes": "正在处理token刷新逻辑"
    },
    {
      "id": "s3",
      "title": "编写单元测试",
      "status": "pending",
      "completed_at": null,
      "notes": null
    }
  ]
}
```

**更新时机:**
- Plan 阶段: 初始创建
- Execute 阶段: 每完成一个子任务即更新 status
- Evaluate 阶段: 根据评估反馈可能新增子任务
- 自迭代: 合并到新 iteration 的 breakdown 中

---

### 3.8 Skills 迭代机制 [修订 P-03/N-05]

inbox.md 3.6.2 要求"基于复盘经验总结文档，迭代项目的agent和skills，降低后续重复犯错的概率":

**MVP 实现方式: 半自动 (Agent 提取 + 用户确认) [修订 N-05]:**

```
归档阶段 (Skills 迭代):
  1. Agent 汇总本轮所有迭代的复盘文档 (execution_pitfalls.md)
  2. Agent 按规则提取经验:
     - 规则: 出现 ≥2 次的同类错误 → 值得沉淀
     - 规则: 导致评分 < 7.0 的根因 → 值得沉淀
     - 规则: 其他 → 仅归档, 不自动沉淀
  3. 生成 skills/evolved/candidate-*.md (候选改进)
  4. 终端输出候选改进清单, 用户执行 /kanban evolve-skills --confirm 确认生效
  5. 确认后更新 agents/*.md, 未经确认的候选保留供参考
```

**判定规则 (解决"哪些经验值得沉淀"):**

| 条件 | 动作 |
|------|------|
| 同类错误在 ≥2 个任务中出现 | 自动纳入候选改进 |
| 错误导致角色评分 < 7.0 | 自动纳入候选改进 |
| 错误导致热迭代而非全量迭代 | 记录但不自动纳入 |
| 一次性问题/环境特有问题 | 仅归档到 execution_pitfalls.md |

**用户命令:**
- `/kanban evolve-skills --list` — 查看候选改进
- `/kanban evolve-skills --confirm` — 确认所有候选生效
- `/kanban evolve-skills --confirm skill-001` — 确认单条生效

**Skills 演化文件:**

```markdown
# evolved/improved-executor.md
# 基于 TASK-001, TASK-003 的复盘经验迭代

## 改进点
1. 增加编译前自动 lint 检查 (TASK-001踩坑)
2. 测试文件与源文件同步创建 (TASK-003复盘)
3. ...

## 预期效果
- 减少执行阶段的 lint 错误率
- 提高测试覆盖率
```

---

### 3.9 崩溃恢复与超时机制 [修订 R-06/N-09]

```json
// config.json timeout 配置
{
  "timeout": {
    "plan_seconds": 300,
    "execute_seconds": 600,
    "evaluate_seconds": 300,
    "single_agent_seconds": 180
  },
  "retry": {
    "max_retries": 2,
    "backoff_seconds": [30, 60]
  }
}
```

**超时检测能力边界 [修订 N-09]:**

MVP 纯 Bash 方案中，Agent 执行由 Skill/LLM 驱动，Bash 不是 Agent 的父进程，无法事中强制终止。超时检测为**事后检测**:

```bash
# 超时检测: 轮询时比较 entered_at 时间戳
check_timeout() {
  local task_id="$1"
  local phase=$(jq -r '.phase_lock' ".kanban/tasks/${task_id}.json")
  local entered=$(jq -r '.entered_at' ".kanban/tasks/${task_id}.json")
  local limit=$(jq -r ".timeout.${phase}_seconds // 300" .kanban/config.json)

  local now=$(date -u +%s)
  local entered_ts=$(date -j -f "%Y-%m-%dT%H:%M:%SZ" "$entered" +%s 2>/dev/null || echo "$now")
  local elapsed=$(( now - entered_ts ))

  if [ "$elapsed" -gt "$limit" ]; then
    jq --arg t "$(date -u +%FT%TZ)" '.status="timeout" | .timeout_at=$t' \
      ".kanban/tasks/${task_id}.json" > "/tmp/${task_id}.tmp" \
      && mv "/tmp/${task_id}.tmp" ".kanban/tasks/${task_id}.json"
    echo "TIMEOUT:${task_id}:${phase}:${elapsed}s > ${limit}s"
    return 1
  fi
  return 0
}
```

> **说明:** MVP 超时检测是"尽力而为"的事后标记。真正的事中控制（如 kill 进程）需要在 V2 TypeScript CLI 中通过进程管理实现。Bash 调度器在每个轮询周期调用 `check_timeout`，超时则标记任务并通知用户。

**恢复策略:**

| 故障场景 | 检测方式 | 恢复动作 |
|---------|---------|---------|
| Agent 超时 | 事后检测: entered_at + 轮询比对 | 标记 `timeout`，通知用户 |
| Agent 崩溃 | 进程退出码非0 / 状态长时间无变化 | 保留已完成产物，从断点恢复 |
| 产物缺失 | Guard 检查失败 | 标记阶段 `incomplete`，重试当前阶段 |
| LLM 服务异常 | API 错误码 | 指数退避重试，达到上限通知用户 |
| Token 超预算 | token_used > token_budget | 立即中断，通知用户 |

**状态恢复:**

任务文件中的 `history` 数组记录完整的阶段转换历史，任何中断都可以从最后成功的阶段恢复:

```json
"history": [
  { "phase": "plan", "iteration": 1, "status": "completed", "exited_at": "..." },
  { "phase": "execute", "iteration": 1, "status": "timeout", "exited_at": null }
]
```

恢复命令: `kanban recover TASK-001` → 检查历史，从最近的 `completed` 阶段重新开始。

### 3.9a 用户决策交互设计 [修订 N-04]

inbox.md 3.5.1 要求"用户参与讨论分析"。以下设计决策交互方式:

**触发条件:**
- 所有评估角色通过 → 用户最终验收
- 达到 max_iterations(6) 仍未通过 → 用户介入讨论

**信息呈现 (自动汇总):**

当进入 user_decision 阶段时，系统自动生成迭代摘要:

```bash
generate_iteration_summary() {
  local task_id="$1"
  local iterations=$(jq -r '.iteration // 1' ".kanban/tasks/${task_id}.json")

  echo "=== ${task_id} 迭代摘要 ==="
  echo "总迭代轮次: ${iterations}"

  # 评分趋势
  echo -e "\n--- 评分趋势 ---"
  for i in $(seq 1 "$iterations"); do
    local dir=".kanban/reports/${task_id}/iteration-${i}"
    echo "Iteration ${i}:"
    for role in code_reviewer qa pm designer; do
      local report="${dir}/${role}_report.json"
      if [ -f "$report" ]; then
        local score=$(jq -r '.score // "N/A"' "$report")
        echo "  ${role}: ${score}"
      fi
    done
  done

  # 主要扣分点 (最近一轮)
  echo -e "\n--- 最近一轮主要扣分点 ---"
  local last_dir=".kanban/reports/${task_id}/iteration-${iterations}"
  for role in code_reviewer qa pm designer; do
    local report="${last_dir}/${role}_report.json"
    if [ -f "$report" ]; then
      local score=$(jq -r '.score // 0' "$report")
      if (( $(echo "$score < 9.0" | bc -l) )); then
        echo "  ${role} (${score}分):"
        jq -r '.improvements[]? | "    - " + .' "$report" 2>/dev/null
      fi
    fi
  done

  echo -e "\n--- 可选操作 ---"
  echo "  /kanban decide ${task_id} --action approve_and_archive"
  echo "  /kanban decide ${task_id} --action restart_from_plan --feedback \"重构认证模块\""
  echo "  /kanban decide ${task_id} --action restart_from_execute --feedback \"补充集成测试\""
  echo "  /kanban decide ${task_id} --action abort"
}
```

**交互命令:**

```
/kanban decide TASK-001 --action <action> [--feedback "用户的讨论意见"]
```

- `--action`: 必选，从 user_decision.options 中选择
- `--feedback`: 可选，用户的讨论结论和指导意见
- 用户反馈记录到 task JSON 的 `user_decision.feedback` 字段

**讨论分析流程:**
1. 系统调用 `generate_iteration_summary` 输出评分趋势和扣分点
2. 终端输出可选操作列表
3. 用户执行 `/kanban decide` 命令
4. Skill 将决策写入 task JSON，触发后续流程

---

### 3.10 Token 预算控制 [修订 R-10]

```json
// config.json
{
  "budget": {
    "per_task": 500000,
    "per_phase": {
      "plan": 50000,
      "execute": 200000,
      "evaluate": 150000
    },
    "warning_threshold": 0.8,
    "hard_limit": true
  }
}
```

**控制策略:**

1. 每阶段开始前检查剩余预算
2. 低于 warning_threshold 时通知用户 (不跳过任何评估角色) [修订 H-03]
3. 达到硬限制时立即中断，通知用户
4. 自迭代时累计计数，防止循环烧 Token
5. **所有评估角色不可跳过** — inbox.md 要求"全部第三方角色都通过"才能完成，Token不足应暂停等用户决策，不可自动跳过任何角色

---

### 3.11 Git Worktree 管理 + 容错 [修订 M-04]

**决策: MVP 集成 agent-worktree (方案A)，增加回退机制**

```bash
# 任务创建时
wt new feature/TASK-001-login

# Agent 执行时 (在 worktree 中)
cd ~/.agent-worktree/workspaces/project/feature-TASK-001-login

# 评估通过后
wt merge -d  # squash 合并并删除 worktree

# 评估未通过 (迭代时复用 worktree)
# 不删除，下一轮继续在同一 worktree 中修改
```

**容错: `wt` 命令失败时回退到原生 git [M-04]:**

```bash
worktree_create() {
  local branch="$1"
  # 优先使用 agent-worktree
  if command -v wt >/dev/null 2>&1; then
    wt new "$branch" && return 0
    echo "WARN: wt command failed, falling back to native git"
  fi
  # 回退: 原生 git worktree
  local wt_dir=".kanban/worktrees/$branch"
  git worktree add "$wt_dir" -b "$branch" HEAD
}

worktree_merge() {
  local branch="$1"
  if command -v wt >/dev/null 2>&1; then
    wt merge -d && return 0
  fi
  # 回退: 原生 git merge
  git checkout main && git merge --squash "$branch" && git branch -D "$branch"
  git worktree prune
}

# 系统初始化检查
check_prerequisites() {
  command -v jq >/dev/null 2>&1 || { echo "ERROR: jq required"; exit 1; }
  command -v git >/dev/null 2>&1 || { echo "ERROR: git required"; exit 1; }
  command -v wt >/dev/null 2>&1 || echo "INFO: agent-worktree not installed, using native git worktree"
}
```

---

### 3.12 并行调度器 [新增 H-02]

inbox.md 需求 2 的核心是"支持多个Agent并行执行"。以下设计并行调度机制:

```
┌────────────────────────────────────────────┐
│             并行调度器 (Scheduler)           │
│                                            │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐│
│  │ TASK-001 │  │ TASK-002 │  │ TASK-003 ││
│  │ Execute  │  │ Plan     │  │ Pending  ││
│  │ Agent-A  │  │ Agent-B  │  │ (waiting)││
│  └──────────┘  └──────────┘  └──────────┘│
│                                            │
│  调度策略:                                   │
│  - max_parallel: 3  (最大并行数)             │
│  - 依赖检查: TASK-003 depends_on TASK-001   │
│  - 资源锁: 同一文件不可同时写入              │
│  - 轮询: 每 N 秒检查任务状态                │
└────────────────────────────────────────────┘
```

**任务依赖声明:**

```json
// tasks/TASK-003.json
{
  "id": "TASK-003",
  "depends_on": ["TASK-001"],
  "status": "pending"
  // TASK-001 完成后 TASK-003 才能开始
}
```

**调度逻辑:**

**职责边界说明:** 在纯 Skill 方案中，并行调度由两层协作完成:
- **Skill 编排层 (Claude Code):** 负责 Agent 生命周期管理（启动 SubAgent、传递 prompt、收集结果），因为 Claude Code 的 Agent Tool 是唯一能启动 AI Agent 的入口
- **Bash 调度器:** 负责任务队列管理（依赖检查、并行度控制、状态轮询、index.json 更新），Skill 通过 Bash 调用调度器函数获取"下一步该做什么"

```bash
# ===== 辅助函数 =====

# 检查是否存在 pending 或活跃任务
has_pending_or_active_tasks() {
  for f in .kanban/tasks/TASK-*.json; do
    [ -f "$f" ] || continue
    local s=$(jq -r '.status' "$f")
    [[ "$s" == "pending" || "$s" == "executing" || "$s" == "evaluating" ]] && return 0
  done
  return 1  # 全部 completed/archived/无任务
}

# 统计当前活跃任务数
count_active_tasks() {
  local count=0
  for f in .kanban/tasks/TASK-*.json; do
    [ -f "$f" ] || continue
    local s=$(jq -r '.status' "$f")
    [[ "$s" == "executing" || "$s" == "evaluating" || "$s" == "planning" ]] && count=$((count + 1))
  done
  echo "$count"
}

# 依赖检查: 所有 depends_on 任务是否已 archived
dependencies_met() {
  local task_id="$1"
  local deps=$(jq -r '.depends_on // [] | .[]' ".kanban/tasks/${task_id}.json")
  [ -z "$deps" ] && return 0  # 无依赖
  for dep in $deps; do
    local dep_status=$(jq -r '.status' ".kanban/tasks/${dep}.json")
    [ "$dep_status" != "archived" ] && return 1
  done
  return 0
}

# 文件级冲突检测 (合并前检查: 两个任务的修改文件列表是否有交集) [修订 N-07]
check_file_conflict() {
  local task1="$1" task2="$2"
  local dir1=$(jq -r '.worktree.path // ""' ".kanban/tasks/${task1}.json")
  local dir2=$(jq -r '.worktree.path // ""' ".kanban/tasks/${task2}.json")
  # 不同 worktree 在运行时天然隔离, 无冲突
  [ -n "$dir1" ] && [ -n "$dir2" ] && [ "$dir1" != "$dir2" ] && return 0
  # 同一 worktree: 检查修改文件列表交集
  local files1=$(jq -r '.modified_files // [] | .[]' ".kanban/tasks/${task1}.json")
  local files2=$(jq -r '.modified_files // [] | .[]' ".kanban/tasks/${task2}.json")
  for f1 in $files1; do
    for f2 in $files2; do
      [ "$f1" = "$f2" ] && return 1  # 有文件冲突
    done
  done
  return 0
}

# ===== 核心调度循环 =====

# 调度器主循环 (由 Skill 的 /kanban run-all 命令触发)
# Skill 按以下模式调用:
#   1. 调 scheduler_next_task 获取下一个可启动的任务ID
#   2. 为该任务启动 SubAgent (通过 Agent Tool)
#   3. SubAgent 完成后更新 task JSON
#   4. 调 scheduler_update_index 同步 index.json
#   5. 回到步骤 1 直到无更多任务

scheduler_run() {
  local max_parallel=$(jq -r '.scheduler.max_parallel // 3' .kanban/config.json)
  local poll_interval=$(jq -r '.scheduler.poll_interval_seconds // 30' .kanban/config.json)

  while has_pending_or_active_tasks; do
    local active=$(count_active_tasks)

    # 尝试启动新任务 (由 Skill 编排层实际启动 SubAgent)
    if [ "$active" -lt "$max_parallel" ]; then
      local next_task=$(scheduler_next_task)
      if [ -n "$next_task" ]; then
        echo "LAUNCH:$next_task"  # Skill 编排层读取此输出, 启动对应 SubAgent
      fi
    fi

    # 等待活跃任务完成 (轮询 task JSON 状态字段)
    wait_for_task_completion "$poll_interval"

    # 处理已完成的任务: 更新 index.json, 检查下游依赖
    process_completed_tasks
  done
  echo "ALL_DONE"
}

# 获取下一个可启动的任务ID
scheduler_next_task() {
  for task_file in .kanban/tasks/TASK-*.json; do
    [ -f "$task_file" ] || continue
    local task_id=$(jq -r '.id' "$task_file")
    local status=$(jq -r '.status' "$task_file")
    if [ "$status" = "pending" ] && dependencies_met "$task_id"; then
      echo "$task_id"
      return
    fi
  done
  # 无可启动任务
}

# 启动任务 (标记为 executing, 记录 entered_at 时间戳)
launch_task() {
  local task_id="$1"
  local now=$(date -u +%FT%TZ)
  jq --arg t "$now" \
     '.status="executing" | .phase="execute" | .phase_lock="execute" | .entered_at=$t' \
    ".kanban/tasks/${task_id}.json" > "/tmp/${task_id}.tmp" \
    && mv "/tmp/${task_id}.tmp" ".kanban/tasks/${task_id}.json"
  scheduler_update_index
}

# 等待活跃任务完成: 轮询 task JSON 状态字段
wait_for_task_completion() {
  local poll_interval="${1:-30}"
  while true; do
    local all_idle=true
    for task_file in .kanban/tasks/TASK-*.json; do
      [ -f "$task_file" ] || continue
      local s=$(jq -r '.status' "$task_file")
      # executing / evaluating / planning = 仍在进行中
      [[ "$s" == "executing" || "$s" == "evaluating" || "$s" == "planning" ]] && all_idle=false && break
    done
    $all_idle && break
    sleep "$poll_interval"
  done
}

# 处理已完成任务: 独占更新 index.json + 记录 modified_files
process_completed_tasks() {
  for task_file in .kanban/tasks/TASK-*.json; do
    [ -f "$task_file" ] || continue
    local task_id=$(jq -r '.id' "$task_file")
    local status=$(jq -r '.status' "$task_file")
    local phase=$(jq -r '.phase // ""' "$task_file")
    # 阶段完成但尚未进入下一阶段的任务
    if [[ "$status" == "completed" || "$status" == "archived" || "$status" == "user_decision" ]]; then
      # 记录修改文件列表 (git diff --name-only) [修订 N-07]
      local wt_path=$(jq -r '.worktree.path // ""' "$task_file")
      if [ -n "$wt_path" ] && [ -d "$wt_path" ]; then
        local modified=$(cd "$wt_path" && git diff --name-only trunk 2>/dev/null | head -50)
        jq --arg f "$modified" '.modified_files=($f | split("\n") | map(select(length>0)))' \
          "$task_file" > "/tmp/${task_id}.tmp" && mv "/tmp/${task_id}.tmp" "$task_file"
      fi
    fi
  done
  scheduler_update_index
}

# 独占更新 index.json (调度器是唯一写入者)
scheduler_update_index() {
  local tasks_summary="[]"
  for task_file in .kanban/tasks/TASK-*.json; do
    [ -f "$task_file" ] || continue
    local summary=$(jq '{id, status, phase, iteration}' "$task_file")
    tasks_summary=$(echo "$tasks_summary" | jq --argjson s "$summary" '. + [$s]')
  done
  local project=$(jq -r '.project // "unknown"' .kanban/config.json)
  local trunk=$(jq -r '.trunk // "main"' .kanban/config.json)
  jq -n \
    --arg p "$project" \
    --arg t "$trunk" \
    --argjson tasks "$tasks_summary" \
    '{project:$p, trunk:$t, tasks:$tasks}' \
    > .kanban/index.json
}
```

**并行调度配置:**

```json
// config.json
{
  "scheduler": {
    "max_parallel": 3,
    "poll_interval_seconds": 30,
    "conflict_strategy": "serialize"
  }
}
```

**Skill 与 Bash 调度器协作模式 [修订 N-01]:**

```
Skill (/kanban run-all)
  │
  ├─ 1. 调 scheduler_run() 进入调度循环
  │     └─ scheduler_next_task() → "LAUNCH:TASK-001"
  │
  ├─ 2. Skill 读到 LAUNCH:TASK-001 → 启动 SubAgent(TASK-001)
  │     └─ SubAgent 在 worktree 中执行 Plan→Execute→Evaluate
  │     └─ SubAgent 完成后更新 tasks/TASK-001.json status
  │
  ├─ 3. wait_for_task_completion() 检测到 TASK-001 status 不再 executing
  │     └─ process_completed_tasks() → 更新 index.json
  │
  ├─ 4. scheduler_next_task() → "LAUNCH:TASK-002"
  │     └─ (重复步骤 2-3)
  │
  └─ 5. has_pending_or_active_tasks() → false → "ALL_DONE"
```

**MVP 并行策略:**
- MVP: 支持 2-3 个任务同时在不同 worktree 中运行
- 每个任务独立 worktree = 天然文件隔离
- Skill 编排器管理 SubAgent 生命周期, Bash 调度器管理任务队列
- index.json 由调度器独占写入 (scheduler_update_index)
- V2: 增加更精细的资源调度和优先级队列

---

## 四、完整执行流程 (v4)

```
1. 用户通过 Skill 创建任务
   → /kanban create "实现用户登录功能"

2. 系统创建 tasks/TASK-001.json，分配 ID
   → 初始化 token_budget, phase_lock = "plan", max_iterations = 6

3. Plan 阶段 (3.1):
   → worktree_create feature/TASK-001-login (wt或原生git)
   → 框架检查: eslint? jest? → 通过/提示安装
   → planner Agent 分析需求 → 产出 requirements.md
   → 产出 task_breakdown.json (结构化，含子任务状态)
   → Guard: 产物完整? 框架就绪? → 通过

4. Execute 阶段 (3.2):
   → executor Agent 在 worktree 中编码
   → 每完成子任务更新 task_breakdown.json
   → 编写单元测试 → 编写集成测试 → 运行测试 → 提交代码
   → 产出 3 个复盘文档 [修订 M-03]:
     → execution_summary.md (总体总结)
     → execution_pitfalls.md (踩坑经验)
     → execution_decisions.md (关键决策)
   → Guard: 代码已提交? 单元测试通过? 集成测试通过? → 通过 [修订 L-03]

5. Evaluate 阶段 (3.3) (全部4角色必须参与 [修订 H-03]):
   → code-reviewer: 架构+代码规范审核 → 8.5分 → 不通过
     → 报告含: 问题 + 改善建议 + 风险点 + architecture_issues
   → qa: 测试审核 → 9.2分 → 通过
     → 报告含: ... + missing_tests 清单
   → pm: 需求验收 → 9.0分 → 通过
     → 报告含: ... + extended_requirements
   → designer: (如适用) 交互评审
     → 报告含: ... + visual_score + interaction_score
   → Guard: 全部4角色已评分? 报告含角色特有字段?

6. 自迭代判断 [修订 H-04/M-01]:
   → code-reviewer 8.5分 (不通过)
   → iteration(1) < max_iterations(6)? → 是 → 继续
   → 问题仅是代码质量? 上一轮 Plan 产物仍有效?
     → 是 → 热迭代 (回到 Execute, 保留 worktree)
     → 否 → 全量迭代 (回到 Plan)
   → 归档本轮报告到 reports/TASK-001/iteration-1/

7. 第二轮 Execute → Evaluate:
   → code-reviewer: 9.1分 → 通过
   → 全部角色通过 → 进入用户决策

8. 用户决策 [修订 H-03/N-04]:
   → generate_iteration_summary → 输出评分趋势 + 扣分点
   → 终端输出 + 写入 .kanban/notifications/ → 通知用户
   → 用户执行 /kanban decide TASK-001 --action approve_and_archive [--feedback "意见"]
   → 用户确认 → worktree_merge 合并到主干
   → 归档任务:
     → 汇总复盘经验
     → 更新 agents/*.md
     → 生成 skills/evolved/*.md
     → 移入 archive/

9. 并行场景 [修订 H-02]:
   → /kanban run-all → 调度器同时运行 TASK-001 和 TASK-002
   → 各自独立 worktree，互不干扰
   → TASK-003 depends_on TASK-001 → 等 TASK-001 归档后自动启动
```

---

## 五、MVP 开发计划 (修订版)

### 5.1 开发优先级

| 优先级 | 模块 | 预计工时 | 依赖 | 修订说明 |
|--------|------|---------|------|---------|
| P0 | 看板数据模型 (每任务独立JSON) | 1-2天 | 无 | [F-03] 并发安全 |
| P0 | 流程引擎 (FSM + Guard) | 2-3天 | 看板模型 | |
| P0 | Git Worktree 管理 (集成agent-worktree) | 1-2天 | 无 | [F-02] 确定方案A |
| P0 | Skill 调用链 (.claude/skills/kanban/SKILL.md + Bash) | 1天 | 无 | [F-01] MVP纯Skill方案 |
| P1 | Agent Adapter 层 + ClaudeCodeAdapter | 2天 | 流程引擎 | [P-01] 多引擎支持 |
| P1 | 评估系统 (客观指标为主) | 2天 | Agent Adapter | [F-04] 防作弊 |
| P1 | 自迭代循环 (热/全量) | 1-2天 | 评估系统 | [F-05] 迭代策略 |
| P1 | 崩溃恢复 + Token预算 | 1天 | 流程引擎 | [R-06/R-10] |
| P2 | 任务拆解持续更新 | 0.5天 | 看板模型 | [P-02] |
| P2 | 评估报告模板 (改善建议+风险点) | 0.5天 | 评估系统 | [审核建议] |
| P2 | Skills 迭代机制 | 1天 | 归档阶段 | [P-03] |
| P2 | OpenCodeAdapter / HermesAdapter | 1天/个 | Agent Adapter | [P-01] 后续引擎 |
| P2 | TypeScript CLI 工具 (可选) | 2天 | 全部模块 | [F-01] V2 |

**MVP 总工时: 11-15天**

### 5.2 项目结构 (MVP — 纯 Skill + Bash)

```
# Skill 安装位置 (Claude Code 标准路径)
.claude/skills/kanban/
├── SKILL.md                         # Skill 入口 (/kanban 命令响应)
│
├── lib/                             # Bash 核心逻辑
│   ├── kanban.sh                    # 看板 CRUD: create_task, move_task, list_tasks
│   ├── workflow.sh                  # FSM 状态机: transition, validate_phase
│   ├── guard.sh                     # 约束检查: isValidTransition, validate_report
│   ├── evaluator.sh                 # 评估调度: run_evaluations, score_check
│   ├── worktree.sh                  # Git Worktree: worktree_create, worktree_merge
│   ├── scheduler.sh                 # 并行调度: scheduler_run, check_conflict
│   ├── recovery.sh                  # 崩溃恢复: recover_task, history_rollback
│   └── self_improve.sh              # 自迭代: hot_iteration, full_iteration
│
├── agents/                          # Agent 角色定义 (Claude Code 原生格式)
│   ├── planner.md                   # frontmatter: tools, model, skills 等
│   ├── executor.md                  # 执行 Agent (可限制只读+执行工具)
│   ├── code-reviewer.md             # 代码审核 (model: opus, 严格风格)
│   ├── qa.md                        # QA 测试
│   ├── pm.md                        # 产品验收
│   └── designer.md                  # 交互/视觉评审
│
├── templates/
│   ├── workflow.json                # 默认流程模板 (FSM 定义)
│   ├── config.json                  # 默认项目配置
│   └── reports/                     # 角色专属报告模板
│       ├── code-reviewer.json       # 必填: architecture_issues, code_quality_score
│       ├── qa.json                  # 必填: missing_tests, test_pass_rate
│       ├── pm.json                  # 必填: extended_requirements, biz_coverage
│       └── designer.json            # 必填: visual_score, interaction_score
│
└── tests/                           # Bash 测试 (bats-core)
    ├── kanban.bats
    ├── workflow.bats
    ├── guard.bats
    └── scheduler.bats
```

```
# 项目仓库中 (由 Skill 管理)
project-root/
├── CLAUDE.md                        # 项目级配置 (max_parallel, scoring 等默认值)
├── package.json                     # npm 包配置 (仅声明 scripts 和依赖 jq)
└── .kanban/                         # 运行时状态 (由 kanban.sh 动态创建)
    ├── config.json                  # 项目配置 (从模板初始化)
    ├── workflow.json                # 流程模板
    ├── index.json                   # 任务索引
    ├── tasks/                       # 每任务独立 JSON
    ├── reports/                     # 评估报告 + 复盘文档
    ├── skills/evolved/              # Skills 迭代产物
    └── archive/                     # 已完成任务归档
```

**设计要点:**
- Skill 代码安装在 `.claude/skills/kanban/` (Claude Code 标准 Skill 路径)
- 运行时状态 `.kanban/` 在项目根目录 (由 kanban.sh 从 templates/ 初始化)
- SKILL.md 中通过 `source "$(dirname "$0")/lib/kanban.sh"` 加载 Bash 模块
- MVP 零编译链: 所有逻辑在 `.sh` + `.md` + `.json` 中，`jq` 是唯一外部依赖
- `templates/reports/` 包含角色专属必填字段定义，Guard 据此验证

**Agent 定义: 使用 Claude Code 原生 agents/ 机制**

agents/ 下的文件使用 Claude Code 标准 Agent 定义格式 (YAML frontmatter + Markdown 正文)，而非自定义 prompt 文件。这样可以利用原生能力:

```markdown
# agents/code-reviewer.md 示例
---
name: code-reviewer
description: 代码质量审核Agent，负责架构审核、代码规范审核、评分
model: opus
tools: Read, Grep, Glob, Bash
disallowedTools: Write, Edit
skills:
  - kanban
---

你是一个严格的代码审核组长。你的职责是审核代码质量，产出审核报告。

审核要求:
- 检查代码架构是否合理
- 检查代码规范是否遵守
- 评分标准: ...
(报告必须包含 score, improvements, risks, architecture_issues, code_style_violations 字段)
```

```markdown
# agents/executor.md 示例
---
name: executor
description: 代码执行Agent，负责编写业务代码、测试、自测
model: sonnet
tools: Read, Write, Edit, Bash, Grep, Glob
skills:
  - kanban
---

你是一个代码执行者。根据 planner 的规划文档编写代码...
```

**原生 Agent 机制带来的好处:**

| 能力 | 原生 agents/ | 自建 prompt 文件 |
|------|-------------|----------------|
| 工具限制 | `tools: Read, Grep` 限制评估 Agent 只读 | 无法限制，继承全部工具 |
| 模型选择 | 审核用 opus，执行用 sonnet | 无法指定 |
| 技能预加载 | `skills: [kanban]` 自动注入上下文 | 需手动拼接 prompt |
| 权限隔离 | `permissionMode: plan` | 无 |
| 独立上下文 | 天然隔离，评估和执行互不干扰 | 需手动管理 |

Skill 通过 Agent tool 的 `subagent_type` 参数调度这些原生 Agent:
```
Agent(subagent_type="code-reviewer", prompt="审核 TASK-001 的代码...")
```

---

## 六、关键设计决策

### 6.1 为什么自建而非使用 CrewAI?

| 考虑点 | CrewAI | 自建 |
|--------|--------|------|
| Agent 执行方式 | Python LLM调用 | AgentAdapter → 多引擎 |
| Git Worktree | 不支持 | 原生集成 |
| 流程强制约束 | 依赖Agent自觉 | Guard 层强约束 |
| 安装方式 | pip install | Claude Code Plugin |
| 多引擎支持 | 仅LLM层面 | Adapter 抽象层 |
| 调试体验 | 黑盒 | 文件系统可观测 |

### 6.2 为什么选择文件系统而非数据库?

- **零依赖:** 不需要额外安装数据库
- **Git 集成:** 看板状态天然纳入版本控制
- **可观测性:** 直接 `cat tasks/TASK-001.json` 查看状态
- **并发安全:** 每任务独立文件，无写入冲突
- **Claude Code 兼容:** Skill 天然读写文件

### 6.3 流程强制约束的实现哲学

inbox.md 提到"AI会出现概率性脱离流程规范执行":

1. **Guard 模式:** 每个阶段退出前强制检查产物完整性
2. **Phase Lock:** 任务 JSON 内 `phase_lock` 字段防止阶段跳跃
3. **最小化 Prompt 依赖:** 流程由代码控制，不由 Agent Prompt 引导
4. **Fail-Fast:** 检查不通过立即中断，不尝试"自我修复"
5. **报告字段强制:** 评估报告必须包含改善建议和风险点

### 6.4 为什么 MVP 用纯 Skill 方案?

- Skill → Bash → JSON 文件 是最短路径
- 避免引入 TypeScript 编译链的额外复杂度
- agent-worktree 已经是 CLI 工具，Skill 直接调用 `wt` 命令即可
- jq 是唯一的系统依赖，几乎 everywhere 可用

---

## 七、Part B — V2 演进路线图 [修订 H-01/M-06]

MVP (Part A) 验证核心流程后，V2 阶段引入以下演进:

### 7.1 TypeScript CLI 工具

当 Skill + Bash 的 FSM 逻辑变得难以维护时，迁移到编译型 CLI:

```
.claude/skills/kanban/SKILL.md → npx multi-agent-kanban <command> → src/cli/index.ts
```

引入时机: 当 Guard/FSM 逻辑超过 ~200 行 Bash 时。SKILL.md 保留作为入口，内部委托给 CLI。

### 7.2 TypeScript CLI 项目结构 (V2)

当 MVP 验证可行后，迁移到 TypeScript 编译型 CLI。Skill 安装目录结构不变，核心逻辑从 Bash 迁移到 npm 包:

```
# Skill 入口保持不变
.claude/skills/kanban/
└── SKILL.md                         # 内部委托给 npx multi-agent-kanban

# npm 包 (独立仓库或 monorepo 子包)
├── src/
│   ├── adapter/
│   │   ├── interface.ts             # AgentAdapter 接口定义
│   │   ├── claude-code.ts           # Claude Code 适配器
│   │   ├── open-code.ts             # OpenCode 适配器
│   │   └── hermes-agent.ts          # Hermes Agent 适配器
│   ├── kanban/
│   │   ├── board.ts                 # 看板索引管理
│   │   └── task.ts                  # 任务管理
│   ├── workflow/
│   │   ├── engine.ts                # FSM 流程引擎
│   │   ├── guard.ts                 # 约束检查器
│   │   └── recovery.ts              # 崩溃恢复
│   ├── evaluator/
│   │   ├── scorer.ts                # 统一评分 (客观 + 主观)
│   │   └── roles/                   # 角色评估器
│   └── cli/
│       └── index.ts                 # CLI 入口
└── tests/
```

迁移策略: `lib/*.sh` → `src/*.ts` 逐一迁移，Bash 函数签名作为 TypeScript 接口约束。

### 7.3 Agent Adapter 多引擎抽象

MVP 只支持 Claude Code。V2 引入统一接口:

```
AgentAdapter interface
  ├── ClaudeCodeAdapter
  ├── OpenCodeAdapter
  └── HermesAgentAdapter
```

### 7.4 高级调度

MVP 支持基本并行 (max_parallel + 简单依赖)。V2 增加:
- 优先级队列
- 资源感知调度 (根据文件大小/复杂度分配Agent)
- 动态并行度调整

### 7.5 LLM 主观评分

MVP 纯客观指标。V2 引入 LLM 主观评分:
- 权重: 客观 50% + 主观 50%
- 交叉评估强制使用不同 session
- V3: 自适应权重校准

---

## 八、风险与缓解 (v4 修订版)

| 风险 | 影响 | 缓解措施 | 状态 |
|------|------|---------|------|
| LLM 评估评分不一致 | 评估结果不稳定 | MVP纯客观指标，V2逐步引入LLM主观 | ✅ 已缓解 |
| 多Agent合并冲突 | 代码丢失 | 不同worktree天然隔离 + rebase + 失败通知 | ✅ 已有 |
| Token成本过高 | 经济不可行 | 预算上限 + 阶段预算 + 暂停等用户决策 | ✅ 已缓解 |
| 长迭代上下文丢失 | Agent遗忘早期信息 | Fresh Context + progress.txt | ✅ 已有 |
| 流程过度僵化 | 合理跳过被阻止 | 用户 override + 热迭代(Guard检查Plan产物有效) | ✅ 已缓解 |
| Agent执行崩溃 | 任务卡死 | 超时检测 + 自动重试 + 状态恢复 + kanban recover | ✅ 已缓解 |
| 评估自我放水 | 评分虚高 | 交叉评估 + 纯客观指标(主) + 分离prompt | ✅ 已缓解 |
| 并发写入冲突 | 数据不一致 | 每任务独立文件 + 调度器独占写index.json | ✅ 已解决 |
| MVP落地路径不清 | 无法开工 | 纯Skill方案确定，CLI移至V2 [H-01] | ✅ 已解决 |
| 并行执行缺失 | 核心功能不全 | 完整Bash调度器实现含核心函数 [H-02/N-01] | ✅ 已解决 |
| 评估角色跳过违规 | 违反需求 | 不可跳过，Token不足暂停通知用户 [H-03] | ✅ 已解决 |
| 迭代轮次不一致 | 5轮vs6轮 | max_iterations=6 [H-04] | ✅ 已解决 |
| wt命令失败 | 系统卡住 | 回退到原生git worktree [M-04] | ✅ 已解决 |
| 引擎不可用 | 任务卡死 | 初始化检查 + 不可用时直接报错 [M-05] | ✅ 已缓解 |
| 通知机制缺失 | 用户不知道 | MVP: 终端输出 + notifications文件 [L-02] | ✅ 已缓解 |
| 测试类型未区分 | Guard不精确 | unit_tests_pass + integration_tests_pass [L-03] | ✅ 已解决 |
| 调度器实现不完整 | 并行无法落地 | 补充 launch_task/wait/process + Skill协作模式 [N-01] | ✅ 已解决 |
| 文件命名不一致 | 开发者困惑 | 全文统一为 3 个独立复盘文档 [N-02] | ✅ 已解决 |
| Guard技术栈不匹配 | 无法参考实现 | 补充 Bash 版 Guard 实现 [N-03] | ✅ 已解决 |
| 用户决策交互缺失 | 流程卡住 | /kanban decide 命令 + 迭代摘要生成 [N-04] | ✅ 已解决 |
| Skills迭代判定存疑 | 形式主义 | 半自动: Agent提取+用户确认+判定规则 [N-05] | ✅ 已解决 |
| 多引擎降级理由不明 | 需求覆盖疑虑 | 明确权衡理由+接口预留+V2扩展路径 [N-06] | ✅ 已解决 |
| 文件冲突检测不精确 | 合并时冲突 | 改为 git diff --name-only + 文件列表交集 [N-07] | ✅ 已解决 |
| 辅助函数缺失 | 调度器不完整 | 补充 has_pending/count_active/scheduler_next_task [N-08] | ✅ 已解决 |
| Bash超时检测有限 | 事后才知 | 明确为事后检测+说明V2事中控制 [N-09] | ✅ 已缓解 |

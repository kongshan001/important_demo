# 技术实现方案 (v2 — 修订版)

> 基于开源项目调研结果，针对 inbox.md 需求的推荐技术方案
> 修订日期: 2026-05-02 | 基于 proposal-review.md 审核意见修订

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
│  │  - Skill 层 (SKILL.md) → 直接响应 /kanban 命令      │      │
│  │  - MCP Server → 标准协议，跨引擎通用接口             │      │
│  │  - CLI 工具 → 编译产物，Skill通过Bash调用           │      │
│  │  - 文件系统 (Markdown + JSON) → 状态持久化           │      │
│  └────────────────────────────────────────────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

---

## 二、技术选型

| 组件 | 技术方案 | 理由 |
|------|---------|------|
| **运行框架** | Claude Code Skill + MCP Server | inbox.md 要求"插件方式安装到 Claude Code" |
| **核心逻辑** | CLI 工具 (TypeScript → Node.js) | FSM/Guard 需要可靠的状态管理，Skill 通过 Bash 调用 |
| **流程引擎** | 自建有限状态机 (FSM) | 现有框架无满足需求的流程强制约束 |
| **Git隔离** | 集成 agent-worktree (MVP) | 已成熟，`wt` CLI 直接调用，避免重造轮子 |
| **Agent执行** | Agent Adapter 抽象层 | 支持多引擎: Claude Code / OpenCode / hermes-agent |
| **状态持久化** | 文件系统 (每任务独立JSON) | 零依赖，无并发问题，与 git 天然集成 |
| **评分系统** | 客观指标为主 (MVP) → 逐步引入LLM主观评分 | 避免冷启动和自我放水问题 |

---

## 三、核心模块设计

### 3.1 Agent 引擎抽象层 (Adapter) [修订 P-01/A-04]

inbox.md 明确要求支持多种Agent引擎，因此设计统一的 AgentAdapter 接口:

```
┌──────────────────────────────┐
│      AgentAdapter (接口)      │
│                              │
│  execute(task) → Result      │
│  getStatus() → AgentStatus   │
│  abort(taskId) → void        │
│  getCapabilities() → Cap[]   │
└──────────┬───────────────────┘
           │
    ┌──────┼──────────┬──────────────┐
    ▼      ▼          ▼              ▼
┌───────┐ ┌──────┐ ┌───────┐ ┌──────────┐
│ CC    │ │ OC   │ │ HA    │ │ Mock     │
│ Adapter│ │Adapter│ │Adapter│ │ Adapter  │
│       │ │      │ │       │ │ (测试用) │
└───────┘ └──────┘ └───────┘ └──────────┘
    │         │        │
    ▼         ▼        ▼
 Claude    OpenCode  hermes-
 Code      CLI       agent
```

**Adapter 接口定义:**

```typescript
interface AgentAdapter {
  name: string;

  execute(task: TaskDefinition, context: ExecutionContext): Promise<AgentResult>;

  abort(taskId: string): Promise<void>;

  isAvailable(): Promise<boolean>;

  getCapabilities(): AgentCapabilities;
}

interface TaskDefinition {
  taskId: string;
  phase: "plan" | "execute" | "evaluate" | "archive";
  role: string;              // planner / executor / code-reviewer / qa / pm / designer
  worktreePath: string;      // 工作目录
  promptFile: string;        // 角色 prompt 文件路径
  artifacts: Artifact[];     // 输入产物
  constraints: Constraint[]; // 约束条件
}

interface AgentResult {
  success: boolean;
  artifacts: Artifact[];     // 输出产物
  score?: number;            // 评估阶段评分
  reportPath?: string;       // 报告文件路径
  tokenUsage?: number;       // Token 消耗
  error?: string;
}

interface AgentCapabilities {
  canWriteCode: boolean;
  canRunTests: boolean;
  canBrowseWeb: boolean;
  canReviewCode: boolean;
  maxContextTokens: number;
}
```

**各引擎适配器实现:**

| Adapter | 实现方式 | 调用接口 |
|---------|---------|---------|
| **ClaudeCodeAdapter** | Claude Code CLI (`claude --print`) 或 SubAgent | Skill 原生 Agent tool |
| **OpenCodeAdapter** | OpenCode CLI (`opencode`) | Bash 子进程调用 |
| **HermesAgentAdapter** | Hermes Agent API/CLI | Bash 子进程调用 |
| **MockAdapter** | 模拟执行，返回预设结果 | 测试专用 |

**引擎选择配置:**

```json
// .kanban/config.json
{
  "engine": {
    "default": "claude-code",
    "roles": {
      "executor": "claude-code",
      "code-reviewer": "claude-code",
      "qa": "claude-code"
    },
    "fallback": "open-code"
  }
}
```

---

### 3.2 Skill 与核心模块调用链 [修订 F-01]

**分层架构:**

```
┌─────────────────────────────────────────────┐
│  SKILL.md (用户入口)                          │
│  /kanban create | status | approve | ...     │
│  ↓ 解析命令 → 调用 CLI                       │
├─────────────────────────────────────────────┤
│  CLI 工具 (TypeScript → 编译为 Node.js)       │
│  kanban create --title "xxx"                 │
│  kanban status                               │
│  kanban approve TASK-001                     │
│  ↓ 操作文件系统                              │
├─────────────────────────────────────────────┤
│  文件系统 (.kanban/)                          │
│  tasks/TASK-001.json  (每任务独立)            │
│  workflow.json  (流程模板)                    │
│  config.json  (项目配置)                      │
│  ↓ 触发 Agent 执行                           │
├─────────────────────────────────────────────┤
│  Agent Adapter → 具体Agent引擎               │
│  ClaudeCodeAdapter / OpenCodeAdapter / ...   │
└─────────────────────────────────────────────┘
```

**SKILL.md 核心逻辑:**

```markdown
## Kanban Skill

当用户输入 `/kanban` 相关命令时:

1. 解析子命令 (create / status / approve / list / archive)
2. 通过 Bash 调用 CLI 工具:
   - `npx multi-agent-kanban create --title "xxx"`
   - `npx multi-agent-kanban status`
   - `npx multi-agent-kanban approve TASK-001`
3. CLI 工具操作 .kanban/ 文件系统
4. 需要Agent执行时，CLI 输出指令，Skill 通过 Agent tool 调度
```

**MVP 简化策略:**

MVP 阶段可以跳过 TypeScript 编译链，直接用 **纯 Skill + Bash + JSON**:

```markdown
<!-- SKILL.md MVP 版本 -->
核心流程由 Skill (Markdown) 编排:
- 状态管理: 直接读写 .kanban/tasks/*.json (Bash: jq)
- Agent 执行: 使用 Claude Code Agent tool
- 流程控制: Skill 内的条件逻辑
- Guard 检查: Bash 脚本验证文件存在性

后续迭代再引入 TypeScript CLI 工具。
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
│       │   ├── self_review.md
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
  "max_iterations": 5,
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
ELSE IF iteration < max_iterations:
    IF 问题仅是代码质量/测试不足 → 热迭代 (回到 Execute)
    ELSE (架构/需求问题) → 全量迭代 (回到 Plan)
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
      "required_artifacts": ["source_code_committed", "self_review.md"],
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
    "max_iterations": 5,
    "exit_all_pass": true,
    "hot_iteration": {
      "trigger": "score >= 7.0 AND no_architecture_issues",
      "restart_from": "execute"
    },
    "full_iteration": {
      "trigger": "score < 7.0 OR architecture_issues",
      "restart_from": "plan"
    }
  },
  "user_decision": {
    "trigger": "all_pass OR max_iterations_reached",
    "options": ["approve_and_archive", "restart_from_plan", "restart_from_execute", "abort"]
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

---

### 3.6 评估防作弊机制 [修订 F-04]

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

**评估报告模板 (含改善建议和风险点):**

```markdown
# 评估报告: {role} — TASK-{id} iteration-{n}

## 评分: {score}/10

## 审核内容
{具体审核了哪些方面}

## 发现的问题
1. {问题描述}
2. ...

## 改善建议 (必填)
1. {具体可操作的改进建议}
2. ...

## 风险点 (必填)
1. {潜在风险及影响}
2. ...

## 质量评估分数构成
- 客观指标: {detail} → {score}
- 主观评估: {detail} → {score}
- 综合: {final_score}
```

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

### 3.8 Skills 迭代机制 [修订 P-03]

inbox.md 3.6.2 要求"基于复盘经验总结文档，迭代项目的agent和skills":

```
归档阶段:
  1. 汇总本轮所有迭代的复盘文档
  2. 提取共性经验和反复出现的问题
  3. 更新 agents/*.md (角色prompt)
  4. 生成 skills/evolved/improved-*.md (迭代后的skill)
  5. 记录迭代前后对比 (哪些改进、预期效果)
```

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

### 3.9 崩溃恢复与超时机制 [修订 R-06]

```typescript
interface ExecutionConfig {
  timeout: {
    plan: 300,      // 秒
    execute: 600,
    evaluate: 300,
    single_agent: 180
  },
  retry: {
    max_retries: 2,
    backoff_seconds: [30, 60]
  }
}
```

**恢复策略:**

| 故障场景 | 检测方式 | 恢复动作 |
|---------|---------|---------|
| Agent 超时 | 超过 timeout 配置 | 标记任务 `timeout`，自动重试 |
| Agent 崩溃 | 进程退出码非0 | 保留已完成产物，从断点恢复 |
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
2. 低于 warning_threshold 时缩减评估角色 (跳过 pm/designer)
3. 达到硬限制时立即中断，通知用户
4. 自迭代时累计计数，防止循环烧 Token

---

### 3.11 Git Worktree 管理

**决策: MVP 集成 agent-worktree (方案A) [修订 F-02]**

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

**V2 考虑:** 如果 agent-worktree 不能满足需求 (如需要更细粒度的控制)，再考虑自建轻量管理器。

---

## 四、完整执行流程 (修订版)

```
1. 用户通过 Skill 创建任务
   → /kanban create "实现用户登录功能"

2. 系统创建 tasks/TASK-001.json，分配 ID
   → 初始化 token_budget, phase_lock = "plan"

3. Plan 阶段:
   → wt new feature/TASK-001-login (创建 worktree)
   → 框架检查: eslint? jest? → 通过/提示安装
   → planner Agent 分析需求 → 产出 requirements.md
   → 产出 task_breakdown.json (结构化，含子任务状态)
   → Guard: 产物完整? 框架就绪? → 通过

4. Execute 阶段:
   → executor Agent 在 worktree 中编码
   → 每完成子任务更新 task_breakdown.json
   → 编写测试 → 运行测试 → 提交代码
   → 产出 self_review.md
   → Guard: 代码已提交? 测试已运行? → 通过

5. Evaluate 阶段 (并行评估，交叉审核):
   → code-reviewer: 代码审核 → 8.5分 → 不通过
     → 报告含: 问题 + 改善建议 + 风险点
   → qa: 测试 → 9.2分 → 通过
   → pm: 需求验收 → 9.0分 → 通过
   → designer: (如适用) 交互评审
   → Guard: 所有角色已评分? 报告含改善建议+风险点?

6. 自迭代判断:
   → code-reviewer 8.5分 (≥7.0，无架构问题) → 热迭代
   → 回到 Execute (保留 worktree 和现有代码)
   → 归档本轮报告到 reports/TASK-001/iteration-1/
   → 检查 Token 预算: 120K/500K → 继续

7. 第二轮 Execute → Evaluate:
   → code-reviewer: 9.1分 → 通过

8. 全部通过 → 用户决策:
   → 通知用户: "TASK-001 全部评估通过，请审核验收"
   → 用户确认 → wt merge -d 合并到主干
   → 归档任务:
     → 汇总复盘经验
     → 更新 agents/*.md
     → 生成 skills/evolved/*.md
     → 移入 archive/
```

---

## 五、MVP 开发计划 (修订版)

### 5.1 开发优先级

| 优先级 | 模块 | 预计工时 | 依赖 | 修订说明 |
|--------|------|---------|------|---------|
| P0 | 看板数据模型 (每任务独立JSON) | 1-2天 | 无 | [F-03] 并发安全 |
| P0 | 流程引擎 (FSM + Guard) | 2-3天 | 看板模型 | |
| P0 | Git Worktree 管理 (集成agent-worktree) | 1-2天 | 无 | [F-02] 确定方案A |
| P0 | Skill 调用链 (SKILL.md + Bash) | 1天 | 无 | [F-01] MVP纯Skill方案 |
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

### 5.2 项目结构

```
multi-agent-kanban/
├── SKILL.md                         # Skill 入口 (用户 /kanban 命令)
├── CLAUDE.md                        # 项目级配置
├── package.json                     # npm 包配置
├── src/
│   ├── adapter/                     # Agent 引擎抽象层 [新增]
│   │   ├── interface.ts             # AgentAdapter 接口定义
│   │   ├── claude-code.ts           # Claude Code 适配器
│   │   ├── open-code.ts             # OpenCode 适配器
│   │   ├── hermes-agent.ts          # Hermes Agent 适配器
│   │   └── mock.ts                  # 测试用 Mock 适配器
│   ├── kanban/
│   │   ├── board.ts                 # 看板索引管理 (index.json)
│   │   ├── task.ts                  # 任务管理 (tasks/*.json)
│   │   └── agent-registry.ts        # Agent 角色注册表
│   ├── workflow/
│   │   ├── engine.ts                # 流程引擎 (FSM)
│   │   ├── guard.ts                 # 约束检查器 (含报告字段验证)
│   │   ├── recovery.ts              # 崩溃恢复 [新增]
│   │   ├── budget.ts                # Token 预算控制 [新增]
│   │   ├── phases/
│   │   │   ├── plan.ts
│   │   │   ├── execute.ts
│   │   │   ├── evaluate.ts
│   │   │   └── archive.ts           # 含 skills 演化 [增强]
│   │   └── self-improve.ts          # 热/全量迭代策略 [增强]
│   ├── worktree/
│   │   └── manager.ts               # 调用 agent-worktree CLI
│   ├── evaluator/
│   │   ├── objective-scorer.ts       # 客观指标评分 (MVP核心) [新增]
│   │   ├── llm-scorer.ts            # LLM 主观评分 (V2)
│   │   ├── code-reviewer.ts
│   │   ├── qa.ts
│   │   ├── pm.ts
│   │   └── designer.ts
│   ├── skills-evolution/            # Skills 迭代模块 [新增]
│   │   ├── analyzer.ts              # 分析复盘文档，提取经验
│   │   └── generator.ts             # 生成改进后的 Agent prompt
│   ├── agents/
│   │   ├── prompts/
│   │   │   ├── planner.md
│   │   │   ├── executor.md
│   │   │   ├── code-reviewer.md     # 严格审核风格 prompt
│   │   │   ├── qa.md
│   │   │   ├── pm.md
│   │   │   └── designer.md
│   │   └── executor.ts
│   └── cli/
│       └── index.ts                 # CLI 入口
├── templates/
│   ├── workflow.json                # 默认流程模板
│   ├── agents/                      # Agent 配置模板
│   ├── reports/                     # 报告模板 (含改善建议+风险点)
│   └── config.json                  # 默认项目配置
└── tests/
    ├── workflow/
    ├── adapter/                     # Adapter 测试
    ├── evaluator/
    └── recovery/                    # 崩溃恢复测试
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
- 后续如有性能需求再引入 CLI 工具
- agent-worktree 已经是 CLI 工具，Skill 直接调用 `wt` 命令即可

---

## 七、风险与缓解 (修订版)

| 风险 | 影响 | 缓解措施 | 状态 |
|------|------|---------|------|
| LLM 评估评分不一致 | 评估结果不稳定 | MVP纯客观指标，V2逐步引入LLM主观 | ✅ 已缓解 |
| 多Agent合并冲突 | 代码丢失 | 冲突检测 + 自动 rebase + 失败通知 | ✅ 已有 |
| Token成本过高 | 经济不可行 | 预算上限 + 阶段预算 + 提前终止 | ✅ 已缓解 [R-10] |
| 长迭代上下文丢失 | Agent遗忘早期信息 | Fresh Context + progress.txt | ✅ 已有 |
| 流程过度僵化 | 合理跳过被阻止 | 用户 override + 热迭代跳过 Plan | ✅ 已缓解 |
| Agent执行崩溃 | 任务卡死 | 超时检测 + 自动重试 + 状态恢复 [R-06] | ✅ 已缓解 |
| 评估自我放水 | 评分虚高 | 交叉评估 + 客观为主 + 分离prompt [F-04] | ✅ 已缓解 |
| 并发写入冲突 | 数据不一致 | 每任务独立文件 [F-03] | ✅ 已解决 |
| Skill与TS架构断层 | 无法落地 | MVP纯Skill方案 [F-01] | ✅ 已解决 |

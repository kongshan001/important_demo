# 技术实现方案

> 基于开源项目调研结果，针对 inbox.md 需求的推荐技术方案

---

## 一、方案概览

```
┌─────────────────────────────────────────────────┐
│              多Agent看板编排系统                    │
│            (Claude Code Plugin)                   │
├─────────────────────────────────────────────────┤
│                                                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐       │
│  │ 看板层    │  │ 流程引擎  │  │ Agent层   │       │
│  │ Kanban   │  │ Workflow  │  │ Agents   │       │
│  │          │  │ Engine    │  │          │       │
│  │ - 任务CRUD│  │ - FSM状态机│  │ - 规划Agent│      │
│  │ - 状态追踪│  │ - 阶段守卫 │  │ - 执行Agent│      │
│  │ - 分配调度│  │ - 约束检查 │  │ - 评估Agent│      │
│  │ - 进度展示│  │ - 循环控制 │  │ - 归档Agent│      │
│  └──────────┘  └──────────┘  └──────────┘       │
│                                                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐       │
│  │ Git隔离层 │  │ 评估层    │  │ 持久化层  │       │
│  │ Worktree  │  │ Evaluator│  │ Storage  │       │
│  │ Manager   │  │          │  │          │       │
│  │           │  │ - 代码审核│  │ - prd.json│      │
│  │ - worktree│  │ - QA测试  │  │ - reports/│      │
│  │   创建/销毁│  │ - 需求验收│  │ - progress│      │
│  │ - 分支管理│  │ - 交互评审│  │ - agents.md│     │
│  │ - 合并策略│  │ - 评分系统│  │          │       │
│  └──────────┘  └──────────┘  └──────────┘       │
│                                                   │
│  ┌──────────────────────────────────────────┐    │
│  │          接口层 (Interface)                │    │
│  │  - CLI (Claude Code Skills/Slash Commands)│    │
│  │  - MCP Server (标准协议)                   │    │
│  │  - 文件系统 (Markdown + JSON)              │    │
│  └──────────────────────────────────────────┘    │
└─────────────────────────────────────────────────┘
```

---

## 二、技术选型

| 组件 | 技术方案 | 理由 |
|------|---------|------|
| **运行框架** | Claude Code Skills + MCP | inbox.md 要求"插件方式安装到 Claude Code" |
| **流程引擎** | 自建有限状态机 (FSM) | 现有框架无满足需求的流程强制约束 |
| **Git隔离** | 复用 agent-worktree 或自建 | agent-worktree 已成熟，可直接集成 |
| **Agent执行** | Claude Code SubAgent | 原生支持 TeamCreate/Agent/TaskCreate |
| **状态持久化** | 文件系统 (JSON + Markdown) | 零依赖，与 git 天然集成，可观测 |
| **评分系统** | LLM-as-Judge + 工具检查混合 | 结构化Prompt + 测试覆盖率等客观指标 |

---

## 三、核心模块设计

### 3.1 看板系统 (Kanban)

**文件结构:**

```
.kanban/
├── board.json              # 全局看板状态
├── workflow.json           # 流程模板配置
├── tasks/
│   ├── TASK-001.json       # 单个任务定义与状态
│   └── TASK-002.json
├── agents/
│   ├── planner.md          # 规划Agent Prompt
│   ├── executor.md         # 执行Agent Prompt
│   ├── code-reviewer.md    # 代码审核Agent Prompt
│   ├── qa.md               # QA Agent Prompt
│   ├── pm.md               # 产品经理Agent Prompt
│   └── designer.md         # 美术/交互Agent Prompt
├── reports/
│   └── TASK-001/
│       ├── iteration-1/
│       │   ├── requirements.md
│       │   ├── task_breakdown.md
│       │   ├── review_report.md
│       │   ├── qa_report.md
│       │   └── self_review.md
│       └── iteration-2/
└── archive/                # 已完成任务归档
```

**board.json 示例:**

```json
{
  "version": "1.0",
  "project": "project-name",
  "trunk": "main",
  "tasks": [
    {
      "id": "TASK-001",
      "title": "实现用户登录功能",
      "description": "基于OAuth2实现用户登录...",
      "status": "executing",
      "phase": "execute",
      "assignee": "executor-agent-1",
      "worktree": "feature/TASK-001-login",
      "worktree_path": "~/.agent-worktree/workspaces/project/feature-TASK-001-login",
      "iteration": 2,
      "max_iterations": 5,
      "scores": {
        "code_review": { "score": 8.5, "passed": false, "report": "reports/TASK-001/iteration-2/code_review.md" },
        "qa": { "score": 9.2, "passed": true, "report": "reports/TASK-001/iteration-2/qa.md" },
        "pm": { "score": 9.0, "passed": true, "report": "reports/TASK-001/iteration-2/pm.md" },
        "design": null
      },
      "created_at": "2026-05-02T10:00:00Z",
      "updated_at": "2026-05-02T14:30:00Z"
    }
  ]
}
```

### 3.2 流程引擎 (Workflow FSM)

**状态机设计:**

```
                    ┌──────────────────────────────────┐
                    │           用户决策                  │
                    └─────┬──────────────┬──────────────┘
                          │              │
                    通过  │              │ 不通过
                          ▼              ▼
                    ┌──────────┐   回到 Plan
                    │  归档     │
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
    └──────┬─────┘  └────┬─────┘
           │              │ 未通过且有剩余迭代
           │              ▼
    ┌──────┴─────┐  ┌──────────┐
    │  Execute   │  │   Plan   │
    │  执行阶段   │  │  规划阶段 │
    │            │──│          │
    └────────────┘  └──────────┘
```

**流程模板配置 (workflow.json):**

```json
{
  "phases": [
    {
      "id": "plan",
      "name": "规划阶段",
      "required_artifacts": [
        "requirements.md",
        "task_breakdown.md"
      ],
      "required_checks": [
        "worktree_exists",
        "static_analysis_ready",
        "unit_test_framework_ready"
      ],
      "exit_condition": "all_artifacts_present AND all_checks_pass"
    },
    {
      "id": "execute",
      "name": "执行阶段",
      "required_artifacts": [
        "source_code",
        "test_code",
        "self_review.md"
      ],
      "exit_condition": "code_committed AND tests_run"
    },
    {
      "id": "evaluate",
      "name": "评估阶段",
      "roles": ["code_reviewer", "qa", "pm", "designer"],
      "pass_threshold": 9.0,
      "exit_condition": "all_roles_scored"
    }
  ],
  "self_improve": {
    "max_iterations": 5,
    "exit_all_pass": true,
    "restart_from": "plan"
  },
  "user_decision": {
    "trigger": "all_pass OR max_iterations_reached",
    "options": ["approve_and_archive", "restart_from_plan", "restart_from_execute"]
  }
}
```

### 3.3 流程强制约束 (Guard)

这是核心创新点，区别于所有现有项目的关键设计。流程检查器不依赖Agent自觉遵守流程，而是通过工具层面的强约束:

**三层约束机制:**

| 约束层 | 实现方式 | 防护目标 |
|--------|---------|---------|
| **Artifact Guard** | 每阶段退出前检查必需文件存在且非空 | 防止跳过产出 |
| **Phase Gate** | `.kanban/phase.lock` 文件记录当前阶段 | 防止阶段跳跃 |
| **Score Validator** | 评估阶段必须所有角色给出评分并达到阈值 | 防止评估走形式 |

**Guard 伪代码:**

```typescript
class PhaseGuard {
  canTransition(taskId: string, from: Phase, to: Phase): boolean {
    // 1. 检查阶段顺序合法性
    if (!this.isValidTransition(from, to)) return false;

    // 2. 检查当前阶段必需产物
    const missingArtifacts = this.checkArtifacts(taskId, from);
    if (missingArtifacts.length > 0) return false;

    // 3. 检查当前阶段必需检查项
    const failedChecks = this.runChecks(taskId, from);
    if (failedChecks.length > 0) return false;

    // 4. 特殊处理评估阶段
    if (from === 'evaluate') {
      const scores = this.getScores(taskId);
      if (!this.allRolesScored(scores)) return false;
    }

    return true;
  }
}
```

### 3.4 Agent 角色定义

**利用 Claude Code 原生能力:**

```yaml
# Team 配置
team_name: "kanban-team"
members:
  - name: "planner"
    role: "规划Agent"
    description: "负责需求分析、任务拆解、工作环境搭建"
    subagent_type: "general-purpose"

  - name: "executor"
    role: "执行Agent"
    description: "负责编码实现、测试编写、程序自测"
    subagent_type: "general-purpose"
    isolation: "worktree"

  - name: "code-reviewer"
    role: "代码审核Agent"
    description: "执行代码审核、架构审核、代码规范审核"
    subagent_type: "general-purpose"

  - name: "qa"
    role: "QA Agent"
    description: "执行单元测试、集成测试等质量把控"
    subagent_type: "general-purpose"

  - name: "pm"
    role: "产品经理Agent"
    description: "执行功能需求验收"
    subagent_type: "general-purpose"

  - name: "designer"
    role: "美术/交互Agent"
    description: "执行客户端表现力验收"
    subagent_type: "general-purpose"
```

### 3.5 Git Worktree 管理

**方案A — 集成 agent-worktree:**

```bash
# 任务分配时
wt new task-XXX -s claude    # 创建 worktree 并启动 Agent

# 任务完成时
wt merge -d                   # 合并并删除 worktree
```

**方案B — 自建轻量管理器:**

```bash
kanban worktree create TASK-001    # 创建
kanban worktree list               # 列出
kanban worktree merge TASK-001     # 合并
kanban worktree clean              # 清理无差异的 worktree
```

### 3.6 评分系统

**混合评分策略:**

```
最终分数 = 客观指标分数 × 40% + LLM主观评分 × 60%
```

| 角色 | 客观指标 | LLM 评分维度 |
|------|---------|-------------|
| 代码审核 | lint通过率、圈复杂度、测试覆盖率 | 架构合理性、命名规范、代码重复度 |
| QA | 测试通过率、覆盖率数值 | 测试完整性、边界覆盖、集成质量 |
| 产品经理 | 需求点覆盖率 | 功能完整性、用户体验、边界场景 |
| 美术/交互 | N/A (客户端适用) | 美观度、交互流畅度、一致性 |

---

## 四、完整执行流程

```
1. 用户通过 CLI/Skill 创建任务
   → /kanban create "实现用户登录功能"

2. 系统创建 board.json 条目，分配 TASK-001

3. Plan 阶段:
   → 创建 worktree: feature/TASK-001-login
   → planner Agent 分析需求 → 产出 requirements.md
   → Guard: worktree存在? 框架就绪? → 通过
   → planner Agent 产出 task_breakdown.md
   → Guard: 产物完整? → 通过 → 进入 Execute

4. Execute 阶段:
   → executor Agent 在 worktree 中编码
   → 编写测试 → 运行测试 → 提交代码
   → 产出 self_review.md
   → Guard: 代码已提交? 测试已运行? → 通过 → 进入 Evaluate

5. Evaluate 阶段 (可并行评估):
   → code-reviewer: 代码审核 → 8.5分 → 不通过
   → qa: 测试 → 9.2分 → 通过
   → pm: 需求验收 → 9.0分 → 通过
   → designer: (如适用) 交互评审

6. 自迭代判断:
   → code-reviewer 未通过 → iteration(1) < max(5) → 回到 Plan
   → 归档本轮评估报告到 reports/TASK-001/iteration-1/

7. 第二轮 Plan → Execute → Evaluate:
   → code-reviewer: 9.1分 → 通过

8. 全部通过 → 用户决策:
   → 通知用户进行人工审核
   → 用户确认 → wt merge 合并到主干
   → 归档任务 → 更新 AGENTS.md 经验
```

---

## 五、MVP 开发计划

### 5.1 开发优先级

| 优先级 | 模块 | 预计工时 | 依赖 |
|--------|------|---------|------|
| P0 | 看板数据模型 + CLI | 2-3天 | 无 |
| P0 | 流程引擎 (FSM + Guard) | 2-3天 | 看板模型 |
| P0 | Git Worktree 管理 | 1-2天 | 无 |
| P1 | Agent 角色定义 + Prompt | 2天 | 流程引擎 |
| P1 | 评估评分系统 | 2天 | Agent 角色 |
| P1 | 自迭代循环 | 1-2天 | 评估系统 |
| P2 | 归档与经验沉淀 | 1天 | 自迭代循环 |
| P2 | Claude Code 插件打包 | 1天 | 全部模块 |

### 5.2 项目结构

```
multi-agent-kanban/
├── SKILL.md                    # Claude Code Skill 入口
├── CLAUDE.md                   # 项目级配置
├── package.json                # npm 包配置
├── src/
│   ├── kanban/
│   │   ├── board.ts            # 看板数据模型
│   │   ├── task.ts             # 任务管理 (CRUD)
│   │   └── agent-registry.ts   # Agent 注册表
│   ├── workflow/
│   │   ├── engine.ts           # 流程引擎 (FSM)
│   │   ├── guard.ts            # 约束检查器
│   │   ├── phases/
│   │   │   ├── plan.ts         # 规划阶段
│   │   │   ├── execute.ts      # 执行阶段
│   │   │   ├── evaluate.ts     # 评估阶段
│   │   │   └── archive.ts      # 归档阶段
│   │   └── self-improve.ts     # 自迭代循环控制
│   ├── worktree/
│   │   ├── manager.ts          # Git Worktree 管理
│   │   └── merge-strategy.ts   # 合并策略
│   ├── evaluator/
│   │   ├── code-reviewer.ts    # 代码审核
│   │   ├── qa.ts               # QA 测试
│   │   ├── pm.ts               # 产品验收
│   │   ├── designer.ts         # 交互评审
│   │   └── scorer.ts           # 评分系统 (客观 + LLM)
│   ├── agents/
│   │   ├── prompts/            # Agent Prompt 模板
│   │   │   ├── planner.md
│   │   │   ├── executor.md
│   │   │   ├── code-reviewer.md
│   │   │   ├── qa.md
│   │   │   ├── pm.md
│   │   │   └── designer.md
│   │   └── executor.ts         # Agent 执行器
│   └── cli/
│       └── index.ts            # CLI 入口
├── templates/
│   ├── workflow.json            # 默认流程模板
│   ├── agents/                  # Agent 配置模板
│   └── reports/                 # 报告模板
└── tests/
    ├── workflow/
    ├── kanban/
    └── evaluator/
```

---

## 六、关键设计决策

### 6.1 为什么不直接使用 CrewAI?

| 考虑点 | CrewAI | 自建 |
|--------|--------|------|
| Agent 执行方式 | Python LLM调用 | 直接用 Claude Code SubAgent |
| Git Worktree | 不支持 | 原生集成 |
| 流程强制约束 | 依赖Agent自觉 | Guard 层强约束 |
| 安装方式 | pip install | Claude Code Plugin |
| 调试体验 | 黑盒 | 文件系统可观测 |
| 多Agent引擎支持 | 仅LLM层面 | 可接入 Claude Code / OpenCode 等 |

### 6.2 为什么选择文件系统而非数据库?

- **零依赖:** 不需要额外安装数据库
- **Git 集成:** 看板状态天然纳入版本控制
- **可观测性:** 直接 `cat board.json` 查看状态
- **可调试:** 任何问题都能通过文件系统排查
- **Claude Code 兼容:** Skill 天然读写文件

### 6.3 流程强制约束的实现哲学

inbox.md 提到"AI会出现概率性脱离流程规范执行"，解决方案的核心原则:

1. **Guard 模式:** 每个阶段退出前强制检查产物完整性
2. **Phase Lock:** 文件锁防止跳过阶段
3. **最小化 Prompt 依赖:** 流程由代码控制，不由 Agent Prompt 引导
4. **Fail-Fast:** 检查不通过立即中断，不尝试"自我修复"

---

## 七、风险与缓解

| 风险 | 影响 | 缓解措施 |
|------|------|---------|
| LLM 评估评分不一致 | 评估结果不稳定 | 混合客观指标 (测试覆盖率占40%) |
| 多Agent合并冲突 | 代码丢失 | 冲突检测 + 合并前自动rebase |
| Token成本过高 | 经济不可行 | 设置预算上限 + 关键节点才调LLM |
| 长迭代上下文丢失 | Agent遗忘早期信息 | Fresh Context + progress.txt 持久化 |
| 流程过度僵化 | 合理的跳过被阻止 | 用户可手动 override Phase Gate |

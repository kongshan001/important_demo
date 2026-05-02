# 开源项目调研总览

> 调研日期: 2026-05-02
> 目标: 为"多Agent看板任务编排系统"(inbox.md) 寻找可复用的开源组件

---

## 一、调研范围

针对 inbox.md 描述的需求，从以下 5 个维度在 GitHub 进行了调研:

1. **多Agent任务编排** — 类似看板的任务分配与追踪
2. **Git Worktree 并行执行** — 多Agent并行开发的隔离机制
3. **工作流模板引擎** — Plan→Execute→Evaluate→Self-improve 强制流程
4. **Claude Code 生态** — 可集成的插件化方案
5. **自迭代循环** — 基于评估反馈自动改进

---

## 二、项目全景

### 2.1 核心 Agent 编排框架

| 项目 | Stars | 语言 | License | 与需求匹配度 | 调研报告 |
|------|-------|------|---------|-------------|---------|
| **CrewAI** | 30K+ | Python | MIT | ★★★★☆ | [crewai.md](research/crewai.md) |
| **OpenHands** | 50K+ | Python | MIT | ★★★☆☆ | [openhands.md](research/openhands.md) |
| **Ralph** | 2K+ | Bash | MIT | ★★★★☆ | [research/ralph.md](research/ralph.md) |
| **agent-worktree** | 1K+ | TypeScript | MIT | ★★★★★ | [agent-worktree.md](research/agent-worktree.md) |
| **AutoGen** (Microsoft) | 40K+ | Python | MIT | ★★★☆☆ | [autogen.md](research/autogen.md) |
| **LangGraph** | 10K+ | Python | MIT | ★★★☆☆ | [langgraph.md](research/langgraph.md) |
| **Magentic-One** (Microsoft) | 5K+ | Python | MIT | ★★★☆☆ | [other-projects.md](research/other-projects.md) |
| **SWE-agent** (Princeton) | 15K+ | Python | MIT | ★★☆☆☆ | [other-projects.md](research/other-projects.md) |

### 2.2 辅助工具与生态

| 项目/资源 | 类型 | 用途 |
|-----------|------|------|
| **Dagger Container-Use** | 容器隔离 | 为每个Agent提供沙箱环境 |
| **Claude Code Agent SDK** | SDK | 原生多Agent编排能力 |
| **MCP (Model Context Protocol)** | 协议 | 标准化工具集成 |
| **Addy Osmani: Self-Improving Agents** | 文章 | 自迭代循环设计参考 |
| **MindStudio: Parallel AI Agents with Git Worktrees** | 教程 | Worktree 并行实践指南 |

---

## 三、需求维度 vs 项目能力矩阵

| 需求维度 | CrewAI | agent-worktree | Ralph | OpenHands | AutoGen | LangGraph | 自建 |
|----------|--------|---------------|-------|-----------|--------|-----------|------|
| 看板任务分配与追踪 | ★★★☆☆ | ☆☆☆☆☆ | ★★☆☆☆ | ☆☆☆☆☆ | ★★☆☆☆ | ★★☆☆☆ | **必须自建** |
| Git Worktree 并行 | ☆☆☆☆☆ | ★★★★★ | ☆☆☆☆☆ | ☆☆☆☆☆ | ☆☆☆☆☆ | ☆☆☆☆☆ | **集成** |
| 多角色Agent评估 | ★★★★☆ | ☆☆☆☆☆ | ★★☆☆☆ | ☆☆☆☆☆ | ★★★☆☆ | ★★☆☆☆ | **参考CrewAI** |
| Plan→Execute→Eval流程 | ★★★☆☆ | ☆☆☆☆☆ | ★★★☆☆ | ☆☆☆☆☆ | ★★☆☆☆ | ★★★☆☆ | **自建引擎** |
| 自迭代循环 | ★★☆☆☆ | ☆☆☆☆☆ | ★★★★☆ | ☆☆☆☆☆ | ★☆☆☆☆ | ★★☆☆☆ | **参考Ralph** |
| 流程强制约束 | ☆☆☆☆☆ | ☆☆☆☆☆ | ☆☆☆☆☆ | ☆☆☆☆☆ | ☆☆☆☆☆ | ☆☆☆☆☆ | **必须自建** |
| Claude Code 集成 | ★★★☆☆ | ★★★★★ | ★★★★★ | ★★☆☆☆ | ☆☆☆☆☆ | ☆☆☆☆☆ | **原生** |
| 插件化安装 | ★★★★☆ | ★★★☆☆ | ★★★★☆ | ★★☆☆☆ | ★★☆☆☆ | ★★☆☆☆ | **设计目标** |

---

## 四、核心结论

1. **无单一项目能完整覆盖** inbox.md 的全部需求，需要组合使用 + 自建核心编排引擎
2. **agent-worktree** 是 Git Worktree 并行开发最成熟的方案，可直接集成
3. **CrewAI** 的角色化 Agent 设计和 Hierarchical Process 是多角色评估的最佳参考
4. **Ralph** 的自迭代循环模式 (Fresh Context + progress.txt) 可直接借鉴
5. **流程强制约束** 是所有项目中都不存在的能力，必须自建 Guard 机制

---

## 五、推荐组合方案

```
自建流程引擎 (FSM + Guard)
  ├── 集成 agent-worktree (Git 隔离)
  ├── 参考 CrewAI (Agent 角色设计)
  ├── 参考 Ralph (自迭代循环)
  └── 基于 Claude Code Skills/MCP (插件化)
```

详细技术方案见 [technical-proposal.md](technical-proposal.md)。

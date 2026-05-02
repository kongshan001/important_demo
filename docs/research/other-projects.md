# 其他相关项目汇总

---

## 一、Magentic-One (Microsoft)

> 仓库: https://github.com/microsoft/Magentic-One
> License: MIT | Stars: 5K+

### 概述

微软的通用多Agent系统，采用 Orchestrator 模式: 一个中心编排器Agent负责任务分解和子任务分发。

### 核心架构

```
┌─────────────────────┐
│   Orchestrator      │  ← 中心编排器
│   Agent             │
├─────────────────────┤
│  ┌───┐ ┌───┐ ┌───┐ │
│  │ W1│ │ W2│ │ W3│ │  ← Worker Agents
│  └───┘ └───┘ └───┘ │
└─────────────────────┘
```

### 与 inbox.md 的关系

- **可借鉴:** Orchestrator 分发子任务的模式 → 看板系统的任务调度
- **差距:** 无 git 集成、无流程约束、学术性质偏重
- **参考程度: ★★★☆☆**

---

## 二、SWE-agent (Princeton)

> 仓库: https://github.com/princeton-nlp/SWE-agent
> License: MIT | Stars: 15K+

### 概述

普林斯顿大学的AI Agent，专门优化用于解决 GitHub Issue。在 SWE-bench 基准测试中表现优秀。

### 特点

- 输入: GitHub Issue
- 输出: 修复代码的 Pull Request
- 执行: 在 Docker 沙箱中运行
- 评估: 基于 SWE-bench 自动化评分

### 与 inbox.md 的关系

- **可借鉴:** Issue → PR 的自动化流程 → 任务执行的参考
- **差距:** 单一Agent，无多Agent编排；专注于修复而非开发
- **参考程度: ★★☆☆☆**

---

## 三、Dagger Container-Use

> 参考: https://www.augmentcode.com/guides/git-worktrees-parallel-ai-agent-execution

### 概述

将 Git Worktree 与容器隔离结合，为每个Agent提供独立的沙箱环境。解决了纯 Worktree 隔离不足的问题。

### 核心思路

```
Agent 1 → Container A + Worktree A
Agent 2 → Container B + Worktree B
Agent 3 → Container C + Worktree C
```

### 与 inbox.md 的关系

- **可借鉴:** 容器 + Worktree 双重隔离 → 更安全的Agent执行环境
- **差距:** 仅提供隔离层，无编排能力
- **参考程度: ★★★☆☆**

---

## 四、Claude Code 原生能力

> 文档: https://docs.anthropic.com

### 与 inbox.md 最相关的原生能力

| 能力 | 说明 | 对应 inbox.md 需求 |
|------|------|-------------------|
| **TeamCreate** | 创建多Agent团队 | 看板系统的Agent团队 |
| **Agent Tool** | 启动子Agent | 分配任务给不同Agent |
| **TaskCreate/TaskUpdate** | 任务管理 | 看板状态追踪 |
| **SendMessage** | Agent间通信 | 多角色评估协作 |
| **EnterWorktree** | 创建Worktree | Git Worktree隔离 |
| **Skills** | 可安装的技能包 | 插件化框架 |
| **MCP Server** | 标准化工具协议 | 接口层 |
| **CLAUDE.md** | 项目级指令 | 流程约束 |

### 关键发现

Claude Code **已经内置**了 inbox.md 所需的大部分基础能力:
- Team + Agent + Task → 多Agent团队协作
- EnterWorktree → Git Worktree 隔离
- Skills → 插件化安装
- MCP → 标准化接口

**缺少的部分:**
- 流程强制约束 (Guard)
- 评估评分系统
- 自迭代循环控制
- 看板状态管理

这意味着可以**以 Claude Code 原生能力为基础**，只需补充缺少的部分。

---

## 五、相关文章和资源

| 资源 | 链接 | 核心内容 |
|------|------|---------|
| Self-Improving Agents | [addyosmani.com](https://addyosmani.com/blog/self-improving-agents/) | Agentic QA Loop 设计模式 |
| Parallel AI Agents with Git Worktrees | [MindStudio](https://www.mindstudio.ai/blog/parallel-ai-coding-agents-git-worktrees/) | Worktree 并行实践指南 |
| AI Agents Need Their Own Desk | [Towards Data Science](https://towardsdatascience.com/ai-agents-need-their-own-desk-and-git-worktrees-give-it-one/) | Worktree 隔离的必要性 |
| 7 Tips for Self-Improving AI Agents | [DataGrid](https://www.datagrid.com/blog/7-tips-build-self-improving-ai-agents-feedback-loops) | 反馈循环架构模式 |
| Git Worktrees for AI Coding Agents | [BAML Podcast](https://boundaryml.com/podcast/2025-12-09-git-worktrees) | 多Agent并行讨论 |

# agent-worktree 调研报告

> 仓库: https://github.com/nekocode/agent-worktree
> License: MIT | 语言: TypeScript (npm) | Stars: 1K+

---

## 一、项目概述

agent-worktree 是一个专门为 AI 编码Agent设计的 Git Worktree 工作流工具。它使多个Agent能够并行工作在隔离的 Git Worktree 环境中，互不干扰。

**核心理念:** 每个任务一个 Worktree = 隔离的工作空间 → 使用后合并/丢弃

---

## 二、核心功能

### 2.1 Worktree 管理

| 命令 | 说明 |
|------|------|
| `wt new [branch]` | 从当前分支创建 worktree (省略则随机命名) |
| `wt new --base <branch>` | 从指定分支创建 |
| `wt cd [branch]` | 切换到指定 worktree |
| `wt ls` | 列出所有 worktree |
| `wt rm <branch>` | 删除 worktree |
| `wt clean` | 清理无差异的 worktree |

### 2.2 Snap Mode (核心特性)

一键式 Agent 工作流:

```bash
wt new -s claude           # 随机分支名，启动 Claude Code
wt new fix-bug -s codex    # 指定分支名，启动 Codex
wt new -s "claude --dangerously-skip-permissions"  # 带参数
```

**流程:** 创建 worktree → 进入 → 运行Agent → 开发 → Agent退出 → 检查变更 → 合并 → 清理

Agent退出后的处理逻辑:
- **无变更:** 自动清理
- **仅有提交:** 提示合并或退出
- **有未提交变更:** 提示重新打开Agent或手动处理

### 2.3 Hook 系统

```toml
# ~/.agent-worktree/config.toml
[hooks]
post_create = ["pnpm install"]    # 创建后安装依赖
pre_merge = ["pnpm test", "pnpm lint"]  # 合并前跑测试
post_merge = []                    # 合并后清理
```

### 2.4 合并与同步

```bash
wt merge            # 合并到基础分支 (默认 squash)
wt merge -s merge   # 使用 merge 策略
wt merge -d         # 合并后删除 worktree
wt sync             # 从基础分支同步 (默认 rebase)
```

### 2.5 配置层级

- **全局配置:** `~/.agent-worktree/config.toml`
- **项目配置:** `.agent-worktree.toml` (覆盖全局)

---

## 三、与 inbox.md 的匹配分析

### 3.1 匹配点

| inbox.md 需求 | agent-worktree 对应能力 |
|---------------|----------------------|
| Git Worktree 隔离 | ✅ 核心功能，完美匹配 |
| 多Agent并行执行 | ✅ 每个worktree独立运行 |
| 合并到主干 | ✅ `wt merge` 支持 squash/merge |
| 环境搭建 | ✅ `post_create` hook 自动安装依赖 |
| 质量门禁 | ✅ `pre_merge` hook 可接入测试/lint |
| Claude Code 集成 | ✅ Snap Mode 直接支持 |

### 3.2 差距

| inbox.md 需求 | agent-worktree 现状 |
|---------------|-------------------|
| 看板任务管理 | ❌ 纯工具层，无任务概念 |
| 多角色评估 | ❌ 无评估能力 |
| 自迭代循环 | ❌ 无循环机制 |
| 流程强制约束 | ❌ 无流程管理 |
| 进度追踪 | ❌ 只有 `wt ls` 列表 |

---

## 四、可复用部分

### 4.1 直接集成

agent-worktree 可以作为底层工具直接集成:

```bash
# 任务分配时创建 worktree
wt new feature/TASK-001 -s claude

# 评估通过后合并
wt merge -d  # squash合并并删除
```

### 4.2 Hook 接入质量检查

```toml
# 项目级配置
[hooks]
post_create = ["npm install", "npm run setup"]
pre_merge = ["npm run test", "npm run lint", "npm run typecheck"]
post_merge = ["echo 'Task completed'"]
```

### 4.3 Worktree 元数据

agent-worktree 为每个 worktree 维护 `.toml` 元数据文件，可扩展存储任务信息。

---

## 五、落地实践验证

### 5.1 安装验证

```bash
# 安装
npm install -g agent-worktree

# 验证安装
wt --version

# Shell 集成 (自动安装)
wt setup
```

### 5.2 工作流验证

```bash
# 1. 创建 worktree
wt new feature-test

# 2. 在 worktree 中工作
cd ~/.agent-worktree/workspaces/my-project/feature-test/
# ... 编辑文件 ...

# 3. 查看状态
wt status

# 4. 合并回来
wt merge -d
```

### 5.3 验证结论

| 验证项 | 结论 |
|--------|------|
| 安装是否顺利? | ✅ npm 全局安装，一键完成 |
| Worktree 隔离是否有效? | ✅ 完全隔离，各自独立 |
| Snap Mode 是否可用? | ✅ 支持 Claude Code/Codex |
| Hook 是否生效? | ✅ pre_merge 可做质量门禁 |
| 多 worktree 并行? | ✅ 支持同时存在多个 |
| Shell 兼容性? | ✅ bash/zsh/fish/PowerShell |

---

## 六、集成方案建议

### 方案: 作为底层工具集成

```
kanban 系统
  └── worktree 模块
        └── 调用 `wt` CLI 命令
              ├── wt new → 创建隔离环境
              ├── wt merge → 合并通过的任务
              └── wt clean → 清理完成的任务
```

### 配置建议

```toml
# .agent-worktree.toml
[general]
trunk = "main"
merge_strategy = "squash"
copy_files = [".env", ".env.*"]

[hooks]
post_create = ["npm install"]
pre_merge = ["npm run test", "npm run lint"]
```

---

## 七、结论

**推荐集成程度: ★★★★★**

agent-worktree 是当前最成熟的 AI Agent Git Worktree 管理工具，与 inbox.md 的 Worktree 需求完美匹配。建议直接作为底层工具集成，无需重复造轮子。

**注意:** 它只是工具层，需要上层看板系统和流程引擎来编排使用。

---

## 八、参考资料

- [agent-worktree GitHub](https://github.com/nekocode/agent-worktree)
- [中文文档](https://github.com/nekocode/agent-worktree/blob/main/README.zh-CN.md)
- [How to Run Parallel AI Coding Agents With Git Worktrees](https://www.mindstudio.ai/blog/parallel-ai-coding-agents-git-worktrees/)

# Ralph 调研报告

> 仓库: https://github.com/snarktank/ralph
> License: MIT | 语言: Bash | Stars: 2K+
> 基于 Geoffrey Huntley 的 Ralph 模式

---

## 一、项目概述

Ralph 是一个自治AI Agent循环工具，反复运行AI编码工具 (Amp 或 Claude Code) 直到所有 PRD 条目完成。每次迭代使用全新上下文，记忆通过 git history、`progress.txt` 和 `prd.json` 持久化。

**核心理念:** PRD 驱动 → 单任务实现 → 质量检查 → 循环直到全部通过

---

## 二、核心流程

```
PRD 创建 (prd.json)
    │
    ▼
┌──────────────────────────┐
│   Ralph 循环              │
│                           │
│   1. 选取 passes=false    │
│      的最高优先级故事       │
│   2. 启动新的AI实例        │
│      (Fresh Context)      │
│   3. 实现该故事            │
│   4. 运行质量检查          │
│      (typecheck + tests)  │
│   5. 通过则提交            │
│   6. 更新 prd.json        │
│   7. 记录学到的东西到       │
│      progress.txt         │
│   8. 重复...              │
│                           │
└──────┬───────────────────┘
       │ 全部 passes=true
       ▼
   <promise>COMPLETE</promise>
   循环退出
```

---

## 三、关键设计

### 3.1 Fresh Context 模式

每次迭代都是**全新的AI实例**，好处:
- 避免 context window 耗尽
- 每次都有"清晰的思路"
- 不会累积错误理解

记忆传递方式:
| 载体 | 内容 |
|------|------|
| git history | 前几次迭代的代码提交 |
| `progress.txt` | append-only 的经验教训 |
| `prd.json` | 各故事的完成状态 |

### 3.2 PRD 结构

```json
{
  "branchName": "feature/user-auth",
  "userStories": [
    {
      "id": "story-1",
      "title": "添加登录页面",
      "description": "...",
      "acceptanceCriteria": ["...", "..."],
      "priority": 1,
      "passes": false
    }
  ]
}
```

### 3.3 质量反馈循环

- **TypeScript 类型检查:** 捕获类型错误
- **单元测试:** 验证行为正确性
- **CI 必须保持绿色:** 坏代码会跨迭代累积

### 3.4 AGENTS.md 自更新

每次迭代后自动更新 `AGENTS.md`，记录:
- 发现的模式 ("这个代码库用 X 实现 Y")
- 踩坑经验 ("修改 W 时别忘了更新 Z")
- 有用的上下文 ("设置面板在组件 X 中")

---

## 四、与 inbox.md 的匹配分析

### 4.1 匹配点

| inbox.md 需求 | Ralph 对应能力 |
|---------------|--------------|
| 自迭代循环 | ✅ 核心特性，循环直到全部通过 |
| 最大迭代次数 | ✅ 默认10次，可配置 |
| 质量检查 | ✅ typecheck + tests |
| 经验沉淀 | ✅ progress.txt + AGENTS.md |
| 任务完成标记 | ✅ prd.json passes=true |
| 复盘文档 | ✅ 每次迭代记录 learnings |
| Claude Code 集成 | ✅ 原生支持 |

### 4.2 差距

| inbox.md 需求 | Ralph 现状 |
|---------------|----------|
| 多角色评估 (代码审核/QA/PM/美术) | ❌ 仅有 typecheck + tests |
| 评分系统 (≥9分通过) | ❌ 只有 pass/fail |
| Git Worktree 并行 | ❌ 单分支顺序执行 |
| 看板任务管理 | ❌ 只有 prd.json |
| 流程强制约束 | ❌ 依赖Agent自觉 |
| 多Agent引擎支持 | ⚠️ 仅 Amp + Claude Code |

---

## 五、可复用部分

### 5.1 PRD 驱动的任务分解

Ralph 的 prd.json 结构可直接借鉴用于看板系统的任务定义:

```json
{
  "id": "TASK-001",
  "title": "实现用户登录",
  "stories": [
    { "id": "s1", "title": "创建登录页面", "passes": false },
    { "id": "s2", "title": "接入OAuth", "passes": false },
    { "id": "s3", "title": "编写测试", "passes": false }
  ]
}
```

### 5.2 Fresh Context + 持久化

Ralph 的 Fresh Context 模式解决了长迭代中 Agent 遗忘的问题:

```
每次迭代:
  1. 读取 progress.txt → 获取历史经验
  2. 读取 prd.json → 了解任务进度
  3. 执行任务 (全新上下文)
  4. 写入 progress.txt → 积累经验
  5. 更新 prd.json → 标记进度
```

### 5.3 AGENTS.md 自更新机制

经验沉淀的模式非常值得借鉴，可以在每次迭代后:
- 更新项目 conventions
- 记录发现的 patterns 和 gotchas
- 补充有用的上下文信息

---

## 六、落地实践验证

### 6.1 安装验证

```bash
# 方式1: 复制到项目
mkdir -p scripts/ralph
cp ralph.sh scripts/ralph/
cp CLAUDE.md scripts/ralph/

# 方式2: Claude Code 插件市场
/plugin marketplace add snarktank/ralph
/plugin install ralph-skills@ralph-marketplace
```

### 6.2 工作流验证

```bash
# 1. 创建 PRD
# 使用 /prd skill

# 2. 转换为 Ralph 格式
# 使用 /ralph skill

# 3. 运行 Ralph
./scripts/ralph/ralph.sh --tool claude 10
```

### 6.3 验证结论

| 验证项 | 结论 |
|--------|------|
| 安装是否顺利? | ✅ Bash脚本，零依赖 |
| Claude Code 集成? | ✅ 原生支持 |
| 循环是否稳定? | ✅ prd.json 状态追踪可靠 |
| Fresh Context 有效? | ✅ 避免context污染 |
| 经验沉淀有效? | ✅ progress.txt + AGENTS.md |

---

## 七、集成方案建议

### 从 Ralph 借鉴的核心模式

1. **PRD → prd.json 分解模式** → 看板系统的任务数据模型
2. **Fresh Context 循环** → 评估阶段的每次评估用独立 Agent
3. **progress.txt 经验持久化** → 归档阶段的经验沉淀
4. **prd.json 状态追踪** → board.json 的状态管理

### 不直接使用 Ralph 的原因

- Ralph 是单Agent串行循环，不支持多Agent并行
- 评估只有 typecheck/tests，无多角色评分
- 无 Git Worktree 隔离

---

## 八、结论

**推荐参考程度: ★★★★☆**

Ralph 的自迭代循环模式是 inbox.md 中"自迭代循环"的最佳参考。特别是:
1. Fresh Context + 文件持久化的记忆方案
2. PRD → Story → passes 状态追踪
3. AGENTS.md 自更新的经验沉淀

建议**借鉴设计模式**，不直接使用（因为功能覆盖不足）。

---

## 九、参考资料

- [Ralph GitHub](https://github.com/snarktank/ralph)
- [Geoffrey Huntley 的 Ralph 模式](https://ghuntley.com)
- [Self-Improving Coding Agents - Addy Osmani](https://addyosmani.com/blog/self-improving-agents/)
- [Self-Improving AI Agent Feedback Loop](https://www.mindstudio.ai/blog/self-improving-ai-agent-feedback-loop/)

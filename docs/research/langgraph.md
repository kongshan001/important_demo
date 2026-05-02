# LangGraph 调研报告

> 仓库: https://github.com/langchain-ai/langgraph
> License: MIT | 语言: Python | Stars: 10K+
> 属于 LangChain 生态

---

## 一、项目概述

LangGraph 是 LangChain 推出的图工作流框架，用于构建有状态的、多参与者的AI应用。通过有向图的方式定义工作流，节点是函数或Agent，边是控制流。

---

## 二、核心架构

### 2.1 图模型

```
[Node] --Edge--> [Node] --Edge--> [Node]
  │                                │
  └── Conditional Edge ────────────┘
```

- **StateGraph:** 共享状态的有向图
- **Node:** 处理函数 (可以是 Agent)
- **Edge:** 固定或条件转移
- **State:** 在节点间传递的共享数据

### 2.2 关键特性

| 特性 | 说明 |
|------|------|
| **持久化状态** | 支持检查点和恢复 |
| **人在回路** | 可在任意节点暂停等待人类输入 |
| **条件分支** | `add_conditional_edges` 动态路由 |
| **并行执行** | 支持节点并行 |
| **循环** | 支持图内循环 |

---

## 三、与 inbox.md 的匹配分析

### 匹配点

| 需求 | LangGraph 能力 |
|------|---------------|
| 流程定义 | ✅ 图模型天然适合 |
| 条件分支 | ✅ conditional_edges |
| 自迭代循环 | ✅ 图内循环支持 |
| 人在回路 | ✅ interrupt + resume |
| 状态持久化 | ✅ checkpointer |
| 并行执行 | ✅ 节点并行 |

### 差距

| 需求 | LangGraph 现状 |
|------|---------------|
| Git Worktree | ❌ 不支持 |
| 代码级Agent执行 | ❌ 需自行实现 |
| 看板UI | ❌ 无 |
| 流程强制约束 | ❌ 图定义灵活但无 Guard |
| Claude Code 集成 | ❌ 需自行集成 |
| LangChain 依赖 | ⚠️ 与 LangChain 耦合 |

---

## 四、可复用部分

### 4.1 图工作流设计模式

LangGraph 的图模型可以启发我们的流程引擎设计:

```python
from langgraph.graph import StateGraph

workflow = StateGraph(TaskState)

# 添加节点 (对应 inbox.md 的阶段)
workflow.add_node("plan", plan_phase)
workflow.add_node("execute", execute_phase)
workflow.add_node("evaluate", evaluate_phase)
workflow.add_node("archive", archive_phase)

# 添加边 (流程逻辑)
workflow.add_edge("plan", "execute")
workflow.add_conditional_edges("evaluate", should_continue, {
    "continue": "plan",    # 自迭代
    "done": "archive"      # 全部通过
})
```

### 4.2 状态检查点

LangGraph 的 checkpointer 机制可用于任务状态持久化和恢复。

---

## 五、结论

**推荐参考程度: ★★★☆☆**

LangGraph 的图工作流模型对流程引擎设计有参考价值，但存在几个问题:
1. **与 LangChain 耦合** — 增加不必要的依赖
2. **不直接支持 Git 操作** — 需要大量自定义
3. **流程约束仍需自建** — 图的灵活性意味着没有强制约束

inbox.md 的需求更适合一个轻量级的自建 FSM，而不是引入完整的 LangGraph。

**可借鉴:** 图工作流的设计模式、状态检查点机制

---

## 六、参考资料

- [LangGraph GitHub](https://github.com/langchain-ai/langgraph)
- [LangGraph 文档](https://langchain-ai.github.io/langgraph/)
- [CrewAI vs LangGraph 对比](https://github.com/crewAIInc/crewAI#how-crewai-compares)

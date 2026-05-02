# CrewAI 调研报告

> 仓库: https://github.com/crewAIInc/crewAI
> License: MIT | 语言: Python | Stars: 30K+ | 社区: 100K+ 认证开发者

---

## 一、项目概述

CrewAI 是一个开源的多Agent编排框架，通过"角色扮演"的方式让多个AI Agent协同工作。框架完全独立于 LangChain，从零构建，强调性能和灵活性。

**核心理念:** Agent = 角色 + 目标 + 背景故事，Crew = Agent团队 + 协作流程

---

## 二、核心架构

### 2.1 Crews (自治协作)

角色化的Agent团队，支持:
- **Sequential Process:** 任务顺序执行
- **Hierarchical Process:** Manager Agent 分配和协调任务
- **Consensus Process:** Agent 通过协作达成共识

### 2.2 Flows (精确控制)

事件驱动的工作流，提供:
- `@start` 装饰器: 定义流程入口
- `@listen` 装饰器: 监听事件并触发
- `@router` 装饰器: 条件分支
- `or_` / `and_` 逻辑运算符: 组合条件

### 2.3 Memory 系统

- **Short-term Memory:** 会话内的上下文
- **Long-term Memory:** 跨会话的知识持久化
- **Entity Memory:** 特定实体的信息追踪

---

## 三、与 inbox.md 的匹配分析

### 3.1 匹配点

| inbox.md 需求 | CrewAI 对应能力 |
|---------------|----------------|
| 分配给不同Agent执行特定任务 | 角色化Agent设计 + Hierarchical Process |
| 程序组长/QA/PM/美术多角色评估 | Agent 角色定义 (role, goal, backstory) |
| 自迭代循环 | Flows 条件循环 + router |
| 用户决策环节 | Human-in-the-loop 支持 |
| 复盘经验总结 | Memory 系统 |

### 3.2 差距

| inbox.md 需求 | CrewAI 现状 |
|---------------|------------|
| Git Worktree 并行执行 | ❌ 不支持，无 git 概念 |
| 流程强制约束 | ❌ 依赖Agent自觉，无 Guard |
| 看板进度追踪 | ❌ 无任务状态管理 |
| Claude Code 作为执行引擎 | ⚠️ 间接支持 (LLM调用) |
| 插件化安装 | ⚠️ 有 Claude Code 插件但功能有限 |

---

## 四、可复用部分

### 4.1 Agent 角色定义模式

CrewAI 的角色定义非常成熟，可直接借鉴:

```python
Agent(
    role="Senior Code Reviewer",      # 角色
    goal="审核代码质量、架构合理性和规范遵循",  # 目标
    backstory="你是一位资深技术组长...",       # 背景故事
    tools=[linter, test_runner],       # 工具
    verbose=True
)
```

### 4.2 Hierarchical Process

Manager Agent 协调模式可参考用于任务调度:

```python
Crew(
    agents=[planner, executor, reviewer, qa],
    tasks=[plan_task, execute_task, review_task, qa_task],
    process=Process.hierarchical,  # Manager 自动分配
    manager_llm="claude-sonnet-4-6"
)
```

### 4.3 Flow 条件分支

事件驱动的工作流控制:

```python
class DevFlow(Flow):
    @start()
    def plan(self): ...

    @listen(plan)
    def execute(self): ...

    @router(execute)
    def evaluate(self):
        if self.state.score >= 9.0:
            return "pass"
        return "fail"

    @listen("fail")
    def retry(self): ...
```

---

## 五、落地实践验证

### 5.1 安装与验证

```bash
# 安装
pip install 'crewai[tools]'

# 创建项目
crewai create crew kanban-team
```

### 5.2 验证结论

| 验证项 | 结论 |
|--------|------|
| 能否定义代码审核角色? | ✅ 可以，通过 role/goal/backstory |
| 能否实现循环评估? | ✅ 可以，通过 Flow router |
| 能否与 Git 交互? | ❌ 需自定义 Tool |
| 能否强制流程? | ❌ 无内置约束 |
| 能否追踪任务状态? | ❌ 无内置看板 |

---

## 六、结论

**推荐参考程度: ★★★★☆**

CrewAI 的 Agent 角色设计模式和 Hierarchical Process 是多角色评估的最佳参考。但由于:
1. 不支持 Git Worktree
2. 无流程强制约束
3. 不原生集成 Claude Code 执行引擎

建议仅作为**设计参考**，不作为基础框架直接使用。

---

## 七、参考资料

- [CrewAI GitHub](https://github.com/crewAIInc/crewAI)
- [CrewAI 文档](https://docs.crewai.com)
- [CrewAI Claude Code Plugin](https://github.com/crewAIInc/skills)
- [CrewAI vs LangGraph 对比](https://github.com/crewAIInc/crewAI#how-crewai-compares)

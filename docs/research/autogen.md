# AutoGen 调研报告

> 仓库: https://github.com/microsoft/autogen
> License: MIT | 语言: Python | Stars: 40K+
> 作者: Microsoft Research

---

## 一、项目概述

AutoGen 是微软开源的多Agent对话框架，专注于通过 Agent 间对话协作来完成复杂任务。核心特点是 Agent 间可以发送和接收消息，形成协作网络。

---

## 二、核心架构

### 2.1 Agent 类型

| 类型 | 说明 |
|------|------|
| **ConversableAgent** | 基础Agent，可发送/接收消息 |
| **AssistantAgent** | AI 助手，默认使用 LLM |
| **UserProxyAgent** | 人类代理，转发人类输入 |
| **GroupChatManager** | 群组聊天管理器 |

### 2.2 协作模式

- **双Agent对话:** 两个Agent一对一协作
- **群组对话:** 多Agent在群组中讨论
- **顺序对话:** 按顺序传递消息
- **嵌套对话:** Agent 内部再创建子对话

---

## 三、与 inbox.md 的匹配分析

### 匹配点

| 需求 | AutoGen 能力 |
|------|-------------|
| 多Agent协作 | ✅ 核心特性 |
| Agent间通信 | ✅ 消息传递机制 |
| 人类参与 | ✅ UserProxyAgent |
| 角色定义 | ✅ system_message 配置 |

### 差距

| 需求 | AutoGen 现状 |
|------|-------------|
| 流程强制约束 | ❌ 依赖对话引导 |
| Git Worktree | ❌ 不支持 |
| 代码执行 | ⚠️ 需配置代码执行器 |
| 任务看板 | ❌ 无 |
| 自迭代循环 | ⚠️ 可通过 max_rounds 限制轮次 |
| Claude Code 集成 | ❌ 需自行集成 |

---

## 四、可复用部分

### 4.1 Agent 消息传递模式

AutoGen 的消息传递架构可作为Agent间通信的参考:

```python
# Agent 间传递评估结果
reviewer = AssistantAgent("code_reviewer")
qa = AssistantAgent("qa")

# reviewer 发送评估给 qa
reviewer.send("代码审核完成，评分 8.5/10", qa)
```

### 4.2 群组对话管理

GroupChatManager 的轮次控制可参考用于自迭代循环:

```python
manager = GroupChatManager(
    groupchat=GroupChat(
        agents=[planner, executor, reviewer],
        max_round=5  # 限制循环轮次
    )
)
```

---

## 五、结论

**推荐参考程度: ★★★☆☆**

AutoGen 的多Agent通信模式有一定参考价值，但其对话驱动的设计与 inbox.md 的代码工作流需求差异较大。缺少 git 集成、流程约束、任务管理等关键能力。

**可借鉴:** Agent 间消息传递模式、群组轮次控制

---

## 六、参考资料

- [AutoGen GitHub](https://github.com/microsoft/autogen)
- [AutoGen 文档](https://microsoft.github.io/autogen/)

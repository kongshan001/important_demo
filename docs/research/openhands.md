# OpenHands 调研报告

> 仓库: https://github.com/All-Hands-AI/OpenHands
> License: MIT | 语言: Python | Stars: 50K+
> 前身: OpenDevin

---

## 一、项目概述

OpenHands 是一个AI驱动的软件开发平台，Agent可以执行人类开发者的所有操作: 修改代码、运行命令、浏览网页、调用API。提供 GUI、CLI、Headless 多种模式。

---

## 二、核心能力

### 2.1 Agent 执行环境

- **代码修改:** 读写文件、编辑代码
- **命令执行:** 运行 shell 命令
- **网页浏览:** 浏览和交互网页
- **API调用:** 调用外部服务
- **Docker 沙箱:** 安全隔离的执行环境

### 2.2 运行模式

| 模式 | 说明 |
|------|------|
| GUI | 浏览器界面 (localhost:3000) |
| CLI | 命令行交互 |
| Headless | 脚本化自动化运行 |
| GitHub Action | 自动处理 Issue |

### 2.3 LLM 支持

最佳适配: `anthropic/claude-sonnet-4-5-20250929`，同时支持多种 LLM。

---

## 三、与 inbox.md 的匹配分析

### 匹配点

| 需求 | OpenHands 能力 |
|------|---------------|
| Agent 执行代码任务 | ✅ 核心能力 |
| 沙箱隔离 | ✅ Docker 隔离 |
| 可编程调用 | ✅ Headless 模式 |
| 自动化运行 | ✅ GitHub Action |

### 差距

| 需求 | OpenHands 现状 |
|------|---------------|
| 多Agent协作 | ❌ 单Agent执行 |
| 看板任务管理 | ❌ 无任务编排 |
| Git Worktree | ❌ 无隔离机制 |
| 流程强制约束 | ❌ 无流程管理 |
| 自迭代循环 | ❌ 无循环机制 |

---

## 四、可复用部分

### 4.1 Docker 沙箱设计

OpenHands 的 Docker 沙箱可以作为Agent安全执行的参考:

```bash
docker run -it --rm \
    -e SANDBOX_RUNTIME_CONTAINER_IMAGE=... \
    -v /var/run/docker.sock:/var/run/docker.sock \
    -p 3000:3000 \
    docker.all-hands.dev/all-hands-ai/openhands:0.58
```

### 4.2 Headless 自动化模式

可以参考其非交互模式的实现方式，用于自动化任务执行。

---

## 五、结论

**推荐参考程度: ★★★☆☆**

OpenHands 是一个优秀的 AI 编码平台，但它是一个**单体Agent执行器**，不是编排框架。对 inbox.md 的直接帮助有限。

**可借鉴:** 沙箱隔离设计、Headless 自动化模式

**不可借鉴:** 不具备多Agent编排、流程管理、看板追踪能力

---

## 六、参考资料

- [OpenHands GitHub](https://github.com/All-Hands-AI/OpenHands)
- [OpenHands 文档](https://docs.all-hands.dev)
- [OpenHands vs SWE-Agent 对比](https://localaimaster.com/blog/openhands-vs-swe-agent)

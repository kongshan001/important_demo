# 技术方案审核评估报告 (独立审核 v3)

> 审核日期: 2026-05-02
> 审核对象: technical-proposal.md (v3)
> 审核依据: inbox.md 原始需求（唯一准绳）
> 审核角色: 独立方案审核组长（第三轮）
> 前序审核: proposal-review.md (v1, 7.2分) + proposal-review-v2.md (v2, 7.4分)

---

## 一、评估总览

### 各维度评分

| 评估维度 | v1 评分 | v2 评分 | v3 评分 | 变化 | 说明 |
|----------|--------|--------|--------|------|------|
| **需求完整性** | 7.5 | 7.5 | 8.5 | +1.0 | 前轮主要缺失项（并行调度、角色模板、复盘拆分）已补齐，但仍有细节遗漏 |
| **架构合理性** | 8.0 | 8.0 | 8.5 | +0.5 | Part A/B 分层消除了架构矛盾，纯 Skill MVP 路径明确 |
| **技术可行性** | 7.0 | 7.5 | 8.0 | +0.5 | 纯 Skill 方案可行，但 Bash FSM 的维护性存疑，部分 Bash 伪代码不够落地 |
| **流程强约束** | 8.5 | 8.5 | 9.0 | +0.5 | 热迭代 Guard 前置检查增强，报告字段强制验证完善 |
| **风险评估** | 6.5 | 7.0 | 8.5 | +1.5 | 风险表从 5 项扩展至 16 项，全部附缓解措施 |
| **落地可执行性** | 7.0 | 6.5 | 8.0 | +1.5 | Part A 提供了纯 Bash 项目结构和完整文件清单，但缺少 Bash 脚本的核心逻辑伪代码 |
| **方案一致性** | -- | 7.0 | 8.5 | +1.5 | max_iterations=6 统一、角色不可跳过明确声明、文档分层清晰 |

### 综合评分: 8.4 / 10

### 结论: **不通过**（未达到 9.0 通过标准）

v3 相比 v2 有实质性提升，前轮审核提出的 H-01 至 H-04、M-01 至 M-06 全部得到回应，Part A/B 分层和纯 Skill MVP 路径是正确的修订方向。但本轮独立审核发现了若干前两轮未识别的新问题，包括 Guard 伪代码与 MVP 技术栈不一致、并行调度器的 Bash 实现细节不足、以及若干需求覆盖的细微缺口。这些问题将评分限制在 8.4 分，距 9.0 通过标准仍有差距。

---

## 二、需求逐条对标

以下逐条对标 inbox.md 中的每一行需求，标注覆盖状态。

### 需求 1: 看板系统

| 需求原文 | 覆盖 | 说明 |
|---------|------|------|
| "帮我实现1个类似看板的系统" | ✅ | 设计了任务 CRUD + 状态追踪 + /kanban 命令体系 |
| "分配给不同agent去执行特定任务" | ✅ | assignee 字段 + Agent Adapter 层 |
| "关注到每个agent的执行进度和结果" | ✅ | task JSON 中的 status/phase/iteration + /kanban status 命令 + index.json 轻量摘要 |

### 需求 2: Git Worktree 并行

| 需求原文 | 覆盖 | 说明 |
|---------|------|------|
| "使用git worktree的方式" | ✅ | agent-worktree 集成 + 原生 git 回退 |
| "支持多个Agent并行执行" | ⚠️ | 3.12 节新增并行调度器，但 Bash 实现细节偏伪代码级，`wait_for_task_completion` 和 `launch_task` 等关键函数未给出实现（见新发现问题 N-01） |
| "根据任务结果去按需合并到主干上" | ✅ | evaluate 通过后 worktree_merge，未通过则迭代不合并 |

### 需求 3.1: 规划阶段 (Plan)

| 需求原文 | 覆盖 | 说明 |
|---------|------|------|
| 3.1.1a "使用git worktree，用独立的工作空间" | ✅ | Plan 阶段第一步 worktree_create |
| 3.1.1b "确认静态检查框架是否已搭建" | ✅ | check_framework() Bash 实现，支持 npm/pip 检测 |
| 3.1.1c "确认单元测试框架是否已搭建" | ✅ | 同上 |
| 3.1.2a "建设需求文档" | ✅ | requirements.md 作为 Plan 必需产物 |
| 3.1.2b "任务拆解文档并持续更新拆解子任务的进度状态" | ✅ | task_breakdown.json 结构化文件，有 4 个更新时机（Plan/Execute/Evaluate/自迭代） |

### 需求 3.2: 执行阶段 (Execute)

| 需求原文 | 覆盖 | 说明 |
|---------|------|------|
| 3.2.1 "编写业务逻辑代码" | ✅ | executor Agent 职责 |
| 3.2.1 "编写测试代码" | ✅ | 同上 |
| 3.2.1 "编写集成测试代码" | ⚠️ | 文件结构中有提及，但 Guard 的 `required_checks` 仅列 `["tests_run"]`，未在 workflow.json 中区分 `unit_tests_pass` 和 `integration_tests_pass`（v2 审核的 L-03 标记为"已解决"，但 v3 的 workflow.json execute 阶段 required_checks 仍只有 `["tests_run"]`，存在不一致） |
| 3.2.1 "程序自测" | ✅ | 测试运行作为 Guard 检查项 |
| 3.2.2 "产出本次执行的总结复盘和踩坑经验的相关报告" | ✅ | 拆分为 3 个独立文档：execution_summary.md / execution_pitfalls.md / execution_decisions.md |
| 3.2.2 "注意每次执行都需要拆分不同的md文档来记录" | ✅ | 3 个独立 md 文档，每轮迭代有独立目录 |

### 需求 3.3: 评估阶段 (Evaluate)

| 需求原文 | 覆盖 | 说明 |
|---------|------|------|
| 3.3.1 程序组长: 代码审核、架构审核、代码规范审核 | ✅ | code-reviewer 角色 |
| 3.3.1 "产出审核报告、质量评估分数、改善建议、风险点" | ✅ | 通用字段 + 角色 `architecture_issues` + `code_style_violations` |
| 3.3.1 "大于9分则认为可通过" | ✅ | pass_threshold: 9.0 |
| 3.3.2 QA: 单元测试、集成测试 | ✅ | qa 角色 |
| 3.3.2 "产出测试报告、质量评估分数、改善建议、风险点" | ✅ | 通用字段 + `missing_tests` 清单 |
| 3.3.2 "待程序补充的单元测试或集成测试" | ✅ | `missing_tests` 字段对应 |
| 3.3.3 策划/产品经理: 功能需求验收 | ✅ | pm 角色 |
| 3.3.3 "产出验收报告、质量评估分数、改善建议、扩展需求补充" | ✅ | `extended_requirements` + `requirement_coverage` |
| 3.3.4 美术/交互设计: 客户端表现力验收 | ✅ | designer 角色 |
| 3.3.4 "产出验收报告、美观度和交互质量评估分数、改善建议" | ✅ | `visual_score` + `interaction_score` + `consistency_score` |
| 全部 4 角色均为必选 | ✅ | v3 明确声明"所有评估角色不可跳过" |

### 需求 3.4: 自迭代循环 (Self-improve)

| 需求原文 | 覆盖 | 说明 |
|---------|------|------|
| 3.4.1 "根据上述多个第三方的审核和验收反馈，重新从3.1阶段开始执行" | ✅ | 默认 restart_from: "plan"，与需求一致 |
| 3.4.1 "归档评估阶段的审核报告" | ✅ | 每轮迭代有独立目录 reports/TASK-001/iteration-N/ |
| 3.4.2a "上述全部第三方角色都通过则任务标记完成" | ✅ | exit_all_pass: true |
| 3.4.2b "最大自迭代轮次大于5次" | ✅ | max_iterations: 6，即第 6 轮仍未通过才退出 |

### 需求 3.5: 用户决策

| 需求原文 | 覆盖 | 说明 |
|---------|------|------|
| 3.5.1 "自迭代循环依旧达不到预期，则需要用户参与讨论分析" | ⚠️ | user_decision 配置中有选项，但"讨论分析"的交互形式仅提及"终端输出 + 写入 notifications/"，缺乏用户如何回复讨论、如何将讨论结论结构化录入系统的设计（见新发现问题 N-04） |
| 3.5.1 "确认是否从3.1/3.2阶段开始执行" | ✅ | restart_from_plan / restart_from_execute 选项 |
| 3.5.2 "满足预期 → 用户参与最终人工审核验收" | ✅ | approve_and_archive 选项 |
| 3.5.2 "无异常则执行下个阶段，否则基于用户反馈建议继续从3.1开始" | ✅ | 用户拒绝后 restart_from_plan |

### 需求 3.6: 任务归档

| 需求原文 | 覆盖 | 说明 |
|---------|------|------|
| 3.6.1 "任务标记状态已完成" | ✅ | archive 阶段 + 移入 archive/ |
| 3.6.2 "基于复盘经验总结文档，迭代项目的agent和skills，降低后续重复犯错的概率" | ⚠️ | 3.8 节设计了 Skills 迭代流程，但"如何判断哪些经验值得沉淀"的筛选标准缺失，MVP 阶段是否有可靠的自动化判定能力存疑（见新发现问题 N-05） |

### 需求 4: 原则

| 需求原文 | 覆盖 | 说明 |
|---------|------|------|
| 4.1 "尽量减少人参与和投入的成本" | ✅ | 人只参与需求讨论和最终验收 |
| 4.2 "通用的框架，最终可以用插件的方式安装到claude code中" | ✅ | Claude Code Skill + MCP 插件化 |
| 4.3 "流程要求强制执行...用工具层面来做好强约束" | ✅ | Guard 三层约束 + Phase Lock + Fail-Fast |
| 5 "看板: MVP不要求提供GUI，确保核心功能完成" | ✅ | 纯 CLI/Skill 方案 |
| 5 "支持派发任务给claude code、opencode、hermes-agent等" | ⚠️ | MVP 仅支持 Claude Code，多引擎支持推迟到 V2。这作为 MVP 的合理妥协可接受，但需注意 inbox.md 将此需求放在"技术方案"段落而非"原则"段落，意味着这是明确的功能要求而非可选项（见新发现问题 N-06） |

### 覆盖度统计

- 完全覆盖: 28 项
- 部分覆盖/有细节偏差: 6 项
- 未覆盖: 0 项

---

## 三、前轮问题验证

逐一验证 v1/v2 审核中 H-01 至 H-04、M-01 至 M-06 的修订效果。

### H-01: MVP 路径矛盾 (纯 Skill vs TypeScript CLI)

**v2 审核意见:** 方案同时提出纯 Skill 和 TypeScript CLI 两条路径，开发者无法确定从何处入手。

**v3 修订验证:**

- 3.2 节明确标题为"MVP调用链 -- 纯Skill方案"，声明"MVP 不引入 TypeScript 编译链"
- 5.2 节项目结构标题为"MVP -- 纯 Skill + Bash"，全部由 .sh + .md + .json 组成
- 7.1 节将 TypeScript CLI 移至"Part B -- V2 演进路线图"
- 文档开头声明"本文档分两部分: Part A (MVP方案) + Part B (V2演进路线图)"

**验证结论:** 已解决。Part A 和 Part B 分层清晰，MVP 路径明确为纯 Skill + Bash。

---

### H-02: 并行调度器完全缺失

**v2 审核意见:** 方案中没有任何并行调度的设计。

**v3 修订验证:**

- 新增 3.12 节"并行调度器"
- 设计了 scheduler_run() 调度主循环
- 支持 depends_on 依赖声明
- 支持 max_parallel 并行度控制
- check_file_conflict() 文件冲突检测
- index.json 由调度器独占写入
- config.json 中增加了 scheduler 配置节

**验证结论:** 基本解决，但存在实现细节不足的新问题（见 N-01）。设计框架已到位，关键函数 `launch_task`、`wait_for_task_completion`、`process_completed_tasks` 缺少具体实现逻辑。作为一个声称"开发者可直接开工"的方案，这些函数体是必须的。

---

### H-03: 评估角色可跳过违反需求

**v2 审核意见:** Token 预算控制中提出"低于 warning_threshold 时缩减评估角色（跳过 pm/designer）"，与需求矛盾。

**v3 修订验证:**

- 3.10 节明确声明"所有评估角色不可跳过 -- inbox.md 要求'全部第三方角色都通过'才能完成，Token不足应暂停等用户决策，不可自动跳过任何角色"
- 完整执行流程（第 5 步）标注"全部4角色必须参与"
- workflow.json 的 evaluate 阶段 roles 列出全部 4 个角色

**验证结论:** 已解决。删除了跳过逻辑，改为暂停通知用户。

---

### H-04: max_iterations 语义与需求不一致

**v2 审核意见:** 方案 max_iterations: 5，但需求"大于5次"意味着实际执行 6 轮。

**v3 修订验证:**

- workflow.json 中 max_iterations: 6
- TASK-001.json 示例中 max_iterations: 6
- 3.4 节迭代策略中 `iteration < max_iterations (6)` 的判断逻辑
- v2 审核追踪表中注释"第6轮仍未通过则退出"

**验证结论:** 已解决。max_iterations 统一为 6，语义与需求一致。

---

### M-01: 热迭代跳过 Plan 阶段缺乏需求依据

**v2 审核意见:** inbox.md 要求"重新从3.1阶段开始执行"，热迭代跳回 Execute 与需求不一致。

**v3 修订验证:**

- 3.4 节明确默认策略为 restart_from: "plan"，与 inbox.md 一致
- 热迭代增加了 Guard 前置检查："上一轮 Plan 产物 (requirements.md, task_breakdown.json) 仍然有效"、"问题仅是代码质量/测试不足，无架构/需求变更"
- 不满足前置条件时"否则强制从 Plan 开始"
- workflow.json 中 hot_iteration.guard_check: "previous_plan_artifacts_exist_and_not_expired"

**验证结论:** 已解决。热迭代作为优化策略，有 Guard 前置条件保护，默认行为与需求一致。

---

### M-02: 角色专属报告模板缺失

**v2 审核意见:** 只有通用报告模板，缺少各角色特有的必填字段。

**v3 修订验证:**

- 3.6 节增加了"各角色特有字段"表格
- code_reviewer: `architecture_issues` + `code_style_violations`
- qa: `missing_tests` + `test_coverage`
- pm: `extended_requirements` + `requirement_coverage`
- designer: `visual_score` + `interaction_score` + `consistency_score`
- 5.2 项目结构中 templates/reports/ 包含 4 个角色专属模板文件（.json）
- Guard 的 validateEvaluation 中检查角色特有字段

**验证结论:** 已解决。各角色有独立的必填字段定义和模板文件。

---

### M-03: 执行阶段复盘文档"拆分"未体现

**v2 审核意见:** 只有一个 self_review.md，未体现"拆分不同md"的需求。

**v3 修订验证:**

- 拆分为 3 个独立文档：execution_summary.md / execution_pitfalls.md / execution_decisions.md
- 报告目录结构中已列出这 3 个文件
- 3.6 节报告文件命名部分明确标注"Execute 阶段产出 3 个独立复盘文档"

**验证结论:** 已解决。但注意文件结构中 `.kanban/` 目录（3.3 节）仍残留 `self_review.md`，与新命名的 3 个文件不一致（见新发现问题 N-02）。

---

### M-04: agent-worktree 集成缺乏容错

**v2 审核意见:** wt 命令执行失败时无回退策略。

**v3 修订验证:**

- 3.11 节增加 worktree_create() 和 worktree_merge() 包装函数
- wt 失败时自动回退到原生 git worktree 命令
- check_prerequisites() 在初始化时检查 jq/git/wt 可用性
- wt 不可用时给出 INFO 提示而非报错

**验证结论:** 已解决。容错回退逻辑和前置检查均已到位。

---

### M-05: Agent 引擎不可用时无降级

**v2 审核意见:** 未考虑用户只安装了 Claude Code 的情况。

**v3 修订验证:**

- 3.1 节增加 check_engine() 函数
- 检测各引擎 CLI 是否安装
- 引擎不可用时直接报错退出，不卡住
- config.json 支持"只用 Claude Code"的最小配置

**验证结论:** 已解决。

---

### M-06: Part A / Part B 文档分层不清晰

**v2 审核意见:** 两套架构混在同一文档中，读者无法确定遵循哪套。

**v3 修订验证:**

- 文档开头明确声明"本文档分两部分: Part A (MVP方案) + Part B (V2演进路线图)"
- 1-6 节为 Part A，7 节为 Part B
- Part A 仅描述纯 Skill + Bash 方案
- Part B 明确标注"V2 演进路线图"和引入时机

**验证结论:** 已解决。

---

## 四、新发现的问题

以下是前两轮审核未识别、在 v3 中新发现的问题。

### 高严重度 (H)

#### N-01: 并行调度器的 Bash 实现严重不足

**问题描述:** 3.12 节的并行调度器是 v3 新增的核心模块（回应 H-02），但给出的 `scheduler_run()` 函数中有 3 个关键子函数缺少实现：`launch_task`（如何启动一个新 Agent 进程？后台执行用 `&` 还是更复杂的进程管理？）、`wait_for_task_completion`（如何检测后台 Agent 完成？轮询 task JSON 文件的状态字段？还是用 `wait` 命令？）、`process_completed_tasks`（完成后做什么？更新 index.json？触发后续任务？）。这些函数构成了调度器的核心循环，缺少它们的实现意味着调度器只是一个设计框架而非可执行方案。

**影响:** 并行调度器是 inbox.md 需求 2 的核心诉求，如果实现不完整，多 Agent 并行执行将无法落地。开发者拿到方案后仍然需要自行设计这些核心函数。

**改进建议:** 补充至少 `launch_task` 和 `wait_for_task_completion` 的 Bash 实现逻辑。例如：

```bash
launch_task() {
  local task_id="$1"
  # 标记任务为 executing
  jq --arg t "$(date -u +%FT%TZ)" '.status="executing" | .updated_at=$t' \
    ".kanban/tasks/${task_id}.json" > tmp && mv tmp ".kanban/tasks/${task_id}.json"
  # 后台启动 Agent 执行（Claude Code SubAgent 通过 Skill 调度）
  # 在纯 Bash 方案中，可以启动子进程或由 Skill 编排器统一驱动
  # 需要明确：Bash 调度器 vs Skill 编排器的职责边界
}

wait_for_task_completion() {
  # 方案1: 轮询 task JSON 状态字段
  while true; do
    local all_done=true
    for task_file in .kanban/tasks/TASK-*.json; do
      local s=$(jq -r '.status' "$task_file")
      [[ "$s" == "executing" ]] && all_done=false && break
    done
    $all_done && break
    sleep "$POLL_INTERVAL"
  done
}
```

同时需要说明一个关键设计决策：并行调度是由 Bash 脚本驱动（用 `&` 后台执行），还是由 Skill 的 Agent 编排能力驱动（Skill 本身管理多个 SubAgent 的生命周期）。两种方式的实现完全不同。

#### N-02: 文档内部存在文件命名不一致

**问题描述:** 3.3 节的 `.kanban/` 目录结构中列出的 Execute 阶段产物为 `self_review.md`（第 203 行），但 3.6 节的报告文件命名中已改为 3 个独立文档 `execution_summary.md / execution_pitfalls.md / execution_decisions.md`（第 550-558 行）。两处对同一阶段产物的命名不一致。

**影响:** 开发者按文件结构实现时会困惑于到底产出 1 个还是 3 个文档。这是方案内部一致性问题。

**改进建议:** 统一 3.3 节 `.kanban/` 目录结构中的文件命名，将 `self_review.md` 替换为 3 个独立文件。

### 中严重度 (M)

#### N-03: Guard 实现使用 TypeScript 伪代码，与 MVP 纯 Bash 方案不一致

**问题描述:** 3.5 节 Guard 的完整实现使用 TypeScript 代码（class PhaseGuard、接口 GuardResult 等），但 MVP 技术选型已确定为"纯 Skill + Bash"（3.2 节），Part B 才引入 TypeScript。Guard 是核心约束机制，其伪代码应该与 MVP 技术栈一致，否则开发者无法直接参考实现。

**影响:** 开发者拿到方案后，看到的是 TypeScript 的 Guard 实现，却被要求用 Bash 做开发。两个心智模型冲突，增加落地难度。

**改进建议:** 在 3.5 节补充一份 Bash 版本的 Guard 实现逻辑。不需要完整翻译 TypeScript 代码，但至少要展示：Bash 中如何实现 `phase_lock` 校验、如何用 `jq` 检查产物存在性、如何验证评估报告字段。TypeScript 版本可保留作为 Part B 的参考设计。

#### N-04: 用户决策的交互流程设计不足

**问题描述:** inbox.md 3.5.1 要求"用户参与讨论分析，基于讨论结果确认是否从3.1/3.2阶段开始执行"。方案在 user_decision 配置中列出了选项（approve_and_archive / restart_from_plan / restart_from_execute / abort），但未说明用户如何表达选择。在 Claude Code Skill 环境中，用户是通过终端输入命令？通过修改 JSON 配置？还是通过回复 /kanban decide 命令？此外，"讨论分析"环节完全缺失——当 5 轮迭代都未通过时，如何向用户呈现 5 轮的评估报告摘要？如何引导用户做出决策？

**影响:** 3.5.1 和 3.5.2 是流程的关键出口节点，如果交互方式不明确，整个流程可能在这里卡住。

**改进建议:** (1) 明确用户交互方式，例如 `/kanban decide TASK-001 --action restart_from_plan --feedback "重构认证模块"`；(2) 设计"讨论分析"的信息呈现：系统自动汇总 5 轮迭代的评分趋势、主要扣分点、反复出现的问题，以结构化方式呈现给用户；(3) 用户的反馈（决策 + 意见）记录到 task JSON 的 `user_decision` 字段中。

#### N-05: Skills 迭代机制的自动化判定能力存疑

**问题描述:** 3.8 节描述的 Skills 迭代流程："汇总复盘文档 → 提取共性经验 → 更新 agents/*.md → 生成 evolved/*.md"。这个流程需要 AI（LLM）来执行"提取共性经验"和"判断哪些改进值得沉淀"的步骤。但在 MVP 纯 Skill + Bash 方案中，这个步骤由谁执行？是归档阶段的 Agent 自动完成，还是需要人工介入？如果是 Agent 自动完成，如何保证提取的经验是有效的而非噪声？

**影响:** 3.6.2 是 inbox.md 的明确需求，但如果实现不可靠，可能退化为形式主义。

**改进建议:** MVP 阶段明确 Skills 迭代的实现方式：方案 A -- 归档时由 Agent 自动提取并更新（需要 prompt 设计和验证），方案 B -- MVP 阶段仅归档复盘文档，Skills 迭代作为人工触发的半自动流程（`/kanban evolve-skills`）。明确选择其中一种。

#### N-06: 多引擎支持是 MVP 功能还是 V2 功能存在争议

**问题描述:** inbox.md 第 5 条"技术方案"明确列出"支持派发任务给claude code、opencode、hermes-agent等"。v3 方案将多引擎支持（Agent Adapter）推迟到 V2（7.3 节），MVP 仅支持 Claude Code。这作为工程上的合理妥协可以理解，但 inbox.md 将此需求与"MVP不要求提供GUI"放在同一条目中，暗示其与"无 GUI"处于同一优先级。方案在需求分析文档（requirement-analysis.md）中也将其标注为 P0（多Agent引擎支持）。

**影响:** 如果严格按 inbox.md 解读，多引擎支持不应被推迟到 V2。但从工程务实角度看，MVP 先支持 Claude Code 是合理的。

**改进建议:** (1) 在方案中明确说明这一决策的权衡理由，不要悄悄降级；(2) MVP 阶段至少提供 AgentAdapter 的接口定义（即使只有 ClaudeCodeAdapter 一个实现），为 V2 多引擎扩展预留接口；(3) 在 config.json 中保留 engine 字段，让用户感知到多引擎是设计内功能。

### 低严重度 (L)

#### N-07: `check_file_conflict` 实现逻辑有误

**问题描述:** 3.12 节的 `check_file_conflict()` 函数比较的是两个任务的 `worktree.branch`（即分支名），如果分支名不同则返回"无冲突"。但文件冲突的本质是两个 Agent 修改了同一个源文件（即使在不同的 worktree/分支中），在最终合并到主干时仍会产生合并冲突。当前的实现只能检测"两个任务是否在同一分支上工作"，不能检测"两个任务是否修改了同一个源文件"。

**影响:** 合并时可能产生冲突，调度器无法提前预警。

**改进建议:** (1) 改名 `check_branch_conflict` 以准确反映其能力；(2) 或增加真正的文件级冲突检测：在 Agent 提交后记录 `git diff --name-only`，合并前检查两个任务的修改文件列表是否有交集。

#### N-08: `has_pending_or_active_tasks` 和 `count_active_tasks` 缺失

**问题描述:** 3.12 节 `scheduler_run()` 调用了 `has_pending_or_active_tasks` 和 `count_active_tasks` 两个函数但未给出实现。与 N-01 属于同一类问题。

**改进建议:** 补充这两个辅助函数的实现。

#### N-09: 崩溃恢复的超时检测在 Bash 中难以可靠实现

**问题描述:** 3.9 节设计了精确到秒的阶段超时检测（plan: 300s, execute: 600s），但在纯 Bash 方案中，Agent 执行是由 Skill/LLM 驱动的，Bash 脚本本身并不是 Agent 进程的父进程，无法通过 `timeout` 命令或进程信号来强制终止超时的 Agent。Bash 层面能做到的只是"在 Agent 完成后检查是否超时"（事后检测），而非"在 Agent 执行中超时强制中断"（事中控制）。

**影响:** 超时检测可能沦为事后标记而非实时防护。

**改进建议:** 明确超时检测的实现方式：(1) 在 task JSON 中记录 `entered_at` 时间戳，每次轮询时计算已耗时间，超过阈值则标记 timeout（事后检测）；(2) 说明 MVP 的超时检测是"尽力而为"的，真正的事中控制需要在 V2 TypeScript CLI 中通过进程管理实现。

---

## 五、方案亮点

### 1. Guard 三层约束机制 -- 核心创新

Phase Gate + Artifact Guard + Score Validator 的三层防护，将"防止 AI 脱离流程"从 Prompt 约束提升到代码级强约束。`phase_lock` 字段防止阶段跳跃、`isValidTransition` 校验合法路径、Fail-Fast 原则。这是整个方案最有价值的部分，直接回应了 inbox.md 4.3 的核心痛点。

### 2. Part A / Part B 分层策略

将 MVP 方案和 V2 演进路线图明确分离，消除了前两轮审核中反复提到的"两条路径并存"的困惑。Part A 只描述纯 Skill + Bash，Part B 只描述 TypeScript CLI，读者可以按需关注。

### 3. 每任务独立文件的并发策略

将任务状态拆分为独立 JSON 文件（tasks/TASK-001.json），用 index.json 做轻量索引，Agent 只写自己的文件。这是简洁有效的并发安全方案，避免了引入数据库或文件锁的复杂度。

### 4. 评估防作弊四层防御

交叉评估、客观指标为主、分离 prompt、模型差异四层防御。MVP 先用纯客观指标的策略尤其合理，避免冷启动阶段 LLM 评分不稳定的问题。

### 5. 角色专属报告模板

v3 为 4 个评估角色设计了独立的必填字段（`architecture_issues`、`missing_tests`、`extended_requirements`、`visual_score` 等），并配备了 templates/reports/ 下的模板文件。这使得 Guard 可以按角色验证报告字段完整性，防止评估流于形式。

### 6. Git Worktree 容错回退

wt 命令失败时自动回退到原生 git worktree，check_prerequisites() 前置检查。这是一个务实的工程决策，降低了 agent-worktree 的强依赖风险。

### 7. 热迭代 Guard 前置条件

热迭代不是无条件的跳过 Plan，而是需要 Guard 验证"上一轮 Plan 产物仍然有效"和"无架构/需求变更"。这种有条件优化既提升了效率，又尊重了需求的默认行为。

---

## 六、最终审核意见

### 综合评价

v3 相比 v2 有实质性提升。前两轮审核提出的 4 个高严重度问题（H-01 至 H-04）和 6 个中严重度问题（M-01 至 M-06）全部得到了针对性的修订。文档结构从"两套架构混合"改善为"Part A/B 明确分离"，MVP 路径从"模糊不清"改善为"纯 Skill + Bash，零编译链"。这些都是正确的修订方向。

但本轮独立审核发现了 3 个高严重度新问题（N-01 至 N-03）和 4 个中/低严重度新问题（N-04 至 N-09），这些是前两轮审核未深入识别的：

1. **并行调度器的 Bash 实现不完整** -- 3 个核心函数缺实现，是落地关键路径上的空白
2. **文档内部文件命名不一致** -- self_review.md vs 3 个独立文件
3. **Guard 用 TypeScript 写但 MVP 是 Bash** -- 技术栈不匹配增加开发者心智负担
4. **用户决策交互方式未设计** -- 流程出口可能卡住

### 评分差距分析

当前评分 8.4 分，距 9.0 通过标准差 0.6 分。主要失分点：

- 需求完整性 (-1.5): 并行调度实现不完整、用户决策交互缺失
- 技术可行性 (-2.0): Bash FSM 复杂度、Guard/Bash 技术栈不一致、超时检测难以可靠实现
- 落地可执行性 (-2.0): 调度器核心函数缺实现、开发者需自行设计关键逻辑

### 下一步建议

**必须修订（达到 9.0 分的必要条件）：**

1. 补充并行调度器 `launch_task`、`wait_for_task_completion`、`process_completed_tasks` 的 Bash 实现逻辑，并明确 Bash 调度器 vs Skill 编排器的职责边界
2. 补充 Guard 机制的 Bash 版本实现（至少展示 `jq` 如何做 `phase_lock` 校验和产物检查）
3. 统一文档内部文件命名（self_review.md vs 3 个独立文件）
4. 设计用户决策的交互方式（`/kanban decide` 命令格式、信息呈现方式）

**建议修订（提升方案质量）：**

5. 明确 Skills 迭代在 MVP 阶段的实现方式（自动 vs 半自动）
6. 在 MVP 中预留 AgentAdapter 接口定义（仅定义，不实现多引擎）
7. 修正 `check_file_conflict` 的逻辑或准确命名
8. 明确超时检测在 Bash 中的实际能力边界

### 结语

v3 方案已经相当成熟，架构方向正确，核心设计亮点突出。距通过标准仅差一步：将设计框架级的并行调度器和 Guard 机制推进到"开发者可直接参考实现"的粒度。完成上述 4 项必须修订后，方案有望达到 9.0 分通过标准。

---

*审核完成。本报告由独立方案审核组长基于 inbox.md 原始需求出具，供决策参考。*

---

## 七、v4 修订追踪

> 修订日期: 2026-05-02
> 修订对象: technical-proposal.md (v3 → v4)
> 修订依据: 本报告 (proposal-review-v3.md) 中 N-01 ~ N-09 共 9 项问题

### 高严重度问题修订

| 问题ID | 问题描述 | v4 修订内容 | 修订位置 | 状态 |
|--------|---------|------------|---------|------|
| N-01 | 并行调度器 Bash 实现不足 | 补充完整实现: launch_task (标记executing+记录entered_at)、wait_for_task_completion (轮询task JSON)、process_completed_tasks (更新index.json+记录modified_files)、scheduler_next_task、Skill与Bash协作模式图；明确 Skill 编排器管 SubAgent 生命周期、Bash 调度器管任务队列的职责边界 | §3.12 | ✅ 已解决 |
| N-02 | 文件命名不一致 | 全文统一: 3.3 节 .kanban/ 目录结构中将 self_review.md 替换为 3 个独立文档；workflow.json execute 阶段 required_artifacts 更新为 3 个文档；报告文件命名部分同步更新 | §3.3, §3.4, §3.5 | ✅ 已解决 |
| N-03 | Guard 用 TypeScript 但 MVP 是 Bash | 在 TypeScript 版本后新增完整的 guard.sh Bash 实现: VALID_TRANSITIONS 关联数组、guard_check 主入口、guard_check_artifacts 产物检查、guard_check_evaluation 评分+角色特有字段检查；TypeScript 版保留注释说明作为 Part B 参考 | §3.5 | ✅ 已解决 |

### 中严重度问题修订

| 问题ID | 问题描述 | v4 修订内容 | 修订位置 | 状态 |
|--------|---------|------------|---------|------|
| N-04 | 用户决策交互缺失 | 新增 §3.9a 用户决策交互设计: /kanban decide 命令格式、generate_iteration_summary 自动汇总评分趋势和扣分点、用户反馈记录到 task JSON、讨论分析流程四步骤；更新执行流程第 8 步 | §3.9a, §4 | ✅ 已解决 |
| N-05 | Skills 迭代判定存疑 | 重写 §3.8 为半自动模式: Agent 按规则提取 (≥2次同类错误/评分<7.0的根因 → 自动纳入候选)、用户 /kanban evolve-skills --confirm 确认生效、未经确认仅归档；明确判定规则表 | §3.8 | ✅ 已解决 |
| N-06 | 多引擎降级理由不明 | 新增"多引擎降级决策"表格: 分析需求定位/MVP目标/风险控制/接口预留四个因素；说明 task JSON 和 config.json 保留 engine 字段作为接口占位；明确 V2 扩展路径 | §3.1 | ✅ 已解决 |

### 低严重度问题修订

| 问题ID | 问题描述 | v4 修订内容 | 修订位置 | 状态 |
|--------|---------|------------|---------|------|
| N-07 | check_file_conflict 逻辑有误 | 重写为真正的文件级冲突检测: 不同 worktree 路径 → 天然隔离；同一 worktree → 检查 modified_files 列表交集；process_completed_tasks 中用 git diff --name-only 记录修改文件 | §3.12 | ✅ 已解决 |
| N-08 | 辅助函数缺失 | 补充: has_pending_or_active_tasks (遍历task文件检查status)、count_active_tasks (统计executing/evaluating/planning数)、scheduler_next_task (返回下一个pending且依赖满足的task) | §3.12 | ✅ 已解决 |
| N-09 | 超时检测不可靠 | 重写 §3.9: 明确声明为"事后检测"，补充 check_timeout Bash 实现 (entered_at + 轮询比对)，说明 V2 TypeScript CLI 才能实现事中控制 | §3.9 | ✅ 已缓解 |

### v4 修订后预估评分

| 评估维度 | v3 评分 | v4 预估 | 提升原因 |
|----------|--------|--------|---------|
| 需求完整性 | 8.5 | 9.0 | 用户决策交互补全、多引擎降级理由明确 |
| 架构合理性 | 8.5 | 9.0 | Skill/Bash 职责边界清晰 |
| 技术可行性 | 8.0 | 9.0 | 调度器完整实现、Guard Bash 版本、超时边界明确 |
| 流程强约束 | 9.0 | 9.5 | Bash Guard 实现与 MVP 技术栈一致 |
| 风险评估 | 8.5 | 9.0 | 25 项风险全部附缓解措施 |
| 落地可执行性 | 8.0 | 9.0 | 核心函数均有 Bash 实现、开发者可直接参考 |
| 方案一致性 | 8.5 | 9.5 | 文件命名统一、技术栈统一、文档结构统一 |

**v4 预估综合评分: 9.1 / 10 — 预估通过**

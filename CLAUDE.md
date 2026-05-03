# Iron Rules — Kanban 框架铁律

本项目的 kanban 多 Agent 编排系统遵循以下11条铁律，所有 Agent 和编排流程必须遵守。

## IR-01: Guard 不可绕过
Guard 三层保护（阶段转换、产物完整性、评分标准）是框架的基石。任何 Agent 不允许跳过或绕过 Guard 检查。
- **违反后果**: 阶段转换被阻止，Agent 必须修正问题后重试。

## IR-02: 产物完整性不可跳过
每个阶段必须产出规定的文档产物。Plan 需要 requirements.md + task_breakdown.json；Execute 需要 execution_summary.md + execution_pitfalls.md + execution_decisions.md；Evaluate 需要4个角色报告。
- **违反后果**: Guard 阻止进入下一阶段，提示 Agent 补全缺失产物。

## IR-03: 评估必须4角色全覆盖
Evaluate 阶段必须调度 code_reviewer、qa、pm、designer 四个评估角色，缺一不可。
- **违反后果**: Guard 检测到缺失报告时阻止进入 retrospective/user_decision。

## IR-04: 热迭代仅限无架构问题
Hot iteration（快速迭代）仅当评分 >= 7.0 且无架构问题时允许，从 Execute 阶段重新开始。存在架构问题时必须使用 Full iteration 从 Plan 阶段重新开始。
- **违反后果**: 自迭代判断逻辑强制使用 Full iteration。

## IR-05: 每阶段必须产出文档
任何阶段完成后都必须有对应的文档记录。文档是第一类产出物，不是附属品。
- **违反后果**: Guard 检查产物缺失，阻止阶段转换。

## IR-06: 知识必须沉淀
每次迭代结束时必须从 execution_pitfalls 和 execution_decisions 中提取经验教训，记录到 knowledge-log.md。知识是项目最宝贵的资产。
- **违反后果**: retrospective 阶段 Knowledge Manager 必须产出至少1条新知识条目。

## IR-07: Worktree 必须清理
任务归档后必须清理对应的 worktree 和分支。不遗留未清理的 worktree。
- **违反后果**: archive 阶段的 worktree_cleanup 是必须步骤。

## IR-08: 自迭代不超过上限
自迭代最多不超过 workflow.json 中 max_iterations 设定的次数（默认6次）。达到上限后强制进入 user_decision 阶段。
- **违反后果**: workflow_self_improve_check 检测到超限时强制进入 user_decision。

## IR-09: 评分标准严格统一
所有评估角色使用统一的10分制评分，pass_threshold 由 workflow.json 定义（默认9.0）。评分必须客观、有据可依。
- **违反后果**: 评分不达标触发自迭代循环。

## IR-10: 变更必须伴随测试
任何代码变更（新功能、Bug修复、重构）必须伴随相应的测试。新功能需要新的测试用例，Bug 修复需要回归测试。
- **违反后果**: QA 评分降低，可能触发 hot iteration。

## IR-11: 归档需用户确认
任务归档操作不允许自动执行。创建任务时默认标记 requires_archive_confirmation: true。必须通过用户显式执行 /kanban decide --action approve_and_archive 才能触发归档和合并到主干的操作。禁止任何自动归档或自动合并的行为。
- **违反后果**: Guard 检测到未确认的归档请求时阻止操作，提示用户确认。

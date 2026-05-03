# 技术决策: ST-007 扩展评分追踪

## 决策 1: history 条目设计

**选择:** 为每个角色的评分独立创建一条 history 条目，而非一次评估创建一条汇总条目。

**原因:**
- 粒度更细，可以追踪单个角色评分的时间线
- 与 workflow.sh 中 phase_transition 的 history 模式一致（每个阶段一条）
- 未来可以按角色过滤 history 中的评分记录

**替代方案:** 一次评估（4角色全部完成后）写入一条包含所有角色评分的汇总条目。未采用因为需要在 evaluator_record_score 之外增加一个汇总函数。

## 决策 2: kanban_score_history 从 report JSON 读取而非 history 数组

**选择:** 遍历 `reports/{task_id}/iteration-*/{role}_report.json` 文件读取评分。

**原因:**
- report JSON 是评分的原始来源，数据最准确
- history 数组中的记录是派生数据，可能因 bug 丢失或不完整
- 归档后 history 数组仍在 task JSON 中可访问，但 report 文件在 reports/ 目录中也保留
- 与 `kanban_progress` 函数保持一致的数据读取方式

## 决策 3: 使用 find 替代 ls -d 遍历目录

**选择:** 使用 `find -maxdepth 1 -type d -name 'iteration-*'` 收集迭代目录。

**原因:**
- `ls -d glob_pattern` 在 nullglob 模式下会回退到 `ls -d .`，列出当前目录
- `find` 在无匹配时静默返回空输出
- `while IFS= read -r` 安全地逐行读取 find 输出
- 数组 + 提前退出检查兼容 `set -u`

## 决策 4: 保留 evaluator_record_score 的原有输出格式

**选择:** 不修改 "Recorded: {role} = {score} ({passed})" 输出格式。

**原因:**
- 下游可能有脚本依赖此输出格式
- 新增的 history 写入是内部行为，不应改变外部接口
- "Recorded" 消息仍然准确反映函数完成了评分记录

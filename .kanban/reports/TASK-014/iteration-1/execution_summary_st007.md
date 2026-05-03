# 执行总结: ST-007 扩展评分追踪

## 完成内容
- ST-007: 扩展评分追踪: 评分快照写入 history (done)

## 修改的文件

### 1. `.claude/skills/kanban/lib/evaluator.sh`

**`evaluator_record_score` 函数增强:**
- 在原有 `.scores.{role}` 写入后，新增将评分快照追加到 `history` 数组的逻辑
- history 条目格式:
  ```json
  {
    "event": "score_recorded",
    "phase": "evaluate",
    "iteration": <current iteration>,
    "role": "<role>",
    "score": <score>,
    "timestamp": "<ISO timestamp>"
  }
  ```
- 使用 `jq` 的 `+=` 操作符追加到 history 数组，不破坏已有条目
- iteration 和 score 使用 `tonumy` / `--argjson` 确保类型正确

**`evaluator_collect_scores` 函数增强:**
- 在展示每个角色的评分后，新增评分汇总行
- 计算已评分角色的平均分（`scale=2` 精度）
- 显示 "Average: X.XX (N/4 roles scored)" 格式
- 当没有任何评分时不显示平均分行

### 2. `.claude/skills/kanban/lib/kanban.sh`

**新增 `kanban_score_history` 函数:**
- 接受 `task_id` 参数，支持活跃任务和归档任务
- 展示表格格式的评分历史对比，包含列: Iteration, code_reviewer, qa, pm, designer, Avg
- 遍历 reports 目录下的 `iteration-*` 子目录
- 从每个角色的 `_report.json` 中提取 score
- 自动计算每轮迭代的平均分
- 缺失报告显示 N/A
- 使用 `find` + `while read` 安全收集迭代目录，避免 `ls -d` + `nullglob` 的兼容性问题
- 对空数组提前返回，兼容 `set -u` 环境

## 实现决策
- history 条目使用 `event` 字段区分与其他 history 记录（如 phase_transition 的记录），保持可追溯性
- `kanban_score_history` 从 report JSON 文件读取数据而非从 history 数组，因为 report 文件是评分的原始来源且在归档后仍可访问
- 使用 `find` 替代 `ls -d` + glob 遍历迭代目录，避免 `nullglob` 导致的 `ls -d .` 误匹配问题

## 测试结果
- 测试文件: `.claude/skills/kanban/test/test_score_history_st007.sh`
- 通过/失败: 44 passed, 0 failed
- 已有测试回归: 32 passed, 0 failed (test_kanban_st003.sh)
- 覆盖场景:
  - evaluator_record_score 向 history 追加单条/多条记录
  - history 条目保留已有条目不破坏
  - evaluator_record_score 仍正确写入 .scores 字段
  - evaluator_collect_scores 显示平均分（全部/部分/无评分）
  - kanban_score_history 表格输出（单轮/多轮/缺失报告/无报告）
  - kanban_score_history 查找归档任务/不存在任务
  - evaluator_record_score 输出格式不变/缺失报告报错

## 已知问题
- 无

# ST-003 执行陷阱记录

## 1. kanban_knowledge_search 的 grep 管道返回空导致 set -e 退出
- **现象**: 原始实现使用 `grep -B 1 -A 3 "$keyword" | grep -A 4 "^### K[0-9]\{3\}"` 两段管道，当关键词匹配到描述行但上下文不足时，第二段 grep 无匹配返回 exit code 1
- **根因**: grep -B 1 只提供 1 行上文，而描述行到标题之间有 2 行间隔，导致标题不在上下文窗口中
- **修复**: 改用两阶段匹配: 先精确匹配标题行，再回退到 -B 5 宽上下文匹配正文，然后用 sed 提取完整条目块

## 2. jq 对浮点数的尾零处理
- **现象**: `jq -r '.score'` 对 JSON 中的 `9.0` 输出 `9`（去掉尾零）
- **影响**: 测试断言期望 `qa=9.0` 但实际输出 `qa=9`
- **解决**: 测试中使用 `grep -q "qa=9"` 替代精确匹配 `qa=9.0`

## 3. KANBAN_DIR 的 source 时序问题
- **现象**: kanban.sh 顶层 `KANBAN_DIR=".kanban"` 在 source 时执行，会覆盖测试中预先设置的绝对路径
- **解决**: 在 source 之后重新设置 KANBAN_DIR 为测试临时目录的绝对路径

## 4. 测试间 ID 污染
- **现象**: 多个测试共享同一个临时目录时，_next_task_id 会扫描已有文件导致 ID 不连续
- **解决**: 每个测试用例创建独立的临时目录（setup/teardown 隔离）

## 5. guard_check_transition 中 evaluate -> user_decision 的兼容性处理
- **现象**: 新配置中 evaluate 应转到 retrospective 而非 user_decision，但旧配置无 retrospective 阶段
- **根因**: 硬编码转换表无法同时支持新旧两种配置
- **解决**: 在 guard_check_transition 中动态读取 workflow.json，检查 retrospective 是否存在。存在时允许 evaluate -> retrospective，不存在时允许 evaluate -> user_decision

## 6. 测试中使用临时 task JSON 进行 artifact 检查
- **现象**: guard_check_artifacts 需要读取 task JSON 获取 iteration，但测试环境中无真实 task
- **解决**: 创建临时 TEST-RETRO-001.json 作为测试 fixture，测试完成后清理

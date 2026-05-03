# 执行陷阱: ST-007 扩展评分追踪

## 陷阱 1: evaluator.sh source 时重置 KANBAN_DIR

**问题:** `evaluator.sh` 文件顶部有 `KANBAN_DIR=".kanban"`，当被 `source` 加载时会覆盖测试设置的 `KANBAN_DIR` 值。这导致测试写入到 worktree 的真实 `.kanban/` 目录而非临时目录。

**解决:** 在 `source evaluator.sh` 之后重新设置 `KANBAN_DIR`。同样的问题存在于 `kanban.sh`、`workflow.sh` 等所有 lib 文件。

**教训:** 所有 lib 文件都有顶级 `KANBAN_DIR=".kanban"` 赋值，测试需要在每个 source 之后重新覆盖。未来可考虑使用条件赋值 `[ -z "$KANBAN_DIR" ] && KANBAN_DIR=".kanban"`。

## 陷阱 2: nullglob 导致 ls -d 误匹配

**问题:** `kanban.sh` 顶部设置了 `shopt -s nullglob`，当 glob `iteration-*` 无匹配时，`ls -d` 命令收到空参数列表，`ls -d` 默认列出当前目录 (`.`)，导致 for 循环迭代一次不存在的目录。

**解决:** 使用 `find` + `while read` 收集目录列表，并在循环前检查数组长度，空则提前返回。同时兼容 `set -u`（未绑定变量报错）环境下的空数组迭代。

## 陷阱 3: set -u 下空数组迭代

**问题:** 测试脚本使用 `set -euo pipefail`，其中 `-u` 会在 `"${array[@]}"` 数组为空时报错 "unbound variable"。

**解决:** 在 `for` 循环前加 `[[ ${#iter_dirs[@]} -eq 0 ]] && return 0` 提前退出。

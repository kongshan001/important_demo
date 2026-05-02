#!/usr/bin/env bash
# scheduler.sh — 并行调度器
# 依赖: jq

# zsh/bash glob 兼容
setopt null_glob 2>/dev/null || shopt -s nullglob 2>/dev/null || true

KANBAN_DIR=".kanban"

# 检查是否存在 pending 或活跃任务
has_pending_or_active_tasks() {
  for f in "$KANBAN_DIR"/tasks/TASK-*.json; do
    [ -f "$f" ] || continue
    local s=$(jq -r '.status' "$f")
    case "$s" in pending|executing|evaluating|planning) return 0 ;; esac
  done
  return 1
}

# 统计活跃任务数
count_active_tasks() {
  local count=0
  for f in "$KANBAN_DIR"/tasks/TASK-*.json; do
    [ -f "$f" ] || continue
    local s=$(jq -r '.status' "$f")
    case "$s" in executing|evaluating|planning) count=$((count + 1)) ;; esac
  done
  echo "$count"
}

# 依赖检查
dependencies_met() {
  local task_id="$1"
  local deps=$(jq -r '.depends_on // [] | .[]' "$KANBAN_DIR/tasks/${task_id}.json")
  [ -z "$deps" ] && return 0
  for dep in $deps; do
    local dep_status=$(jq -r '.status' "$KANBAN_DIR/tasks/${dep}.json")
    [ "$dep_status" != "archived" ] && return 1
  done
  return 0
}

# 文件级冲突检测
check_file_conflict() {
  local task1="$1" task2="$2"
  local dir1=$(jq -r '.worktree.path // ""' "$KANBAN_DIR/tasks/${task1}.json")
  local dir2=$(jq -r '.worktree.path // ""' "$KANBAN_DIR/tasks/${task2}.json")
  [ -n "$dir1" ] && [ -n "$dir2" ] && [ "$dir1" != "$dir2" ] && return 0
  local files1=$(jq -r '.modified_files // [] | .[]' "$KANBAN_DIR/tasks/${task1}.json")
  local files2=$(jq -r '.modified_files // [] | .[]' "$KANBAN_DIR/tasks/${task2}.json")
  for f1 in $files1; do
    for f2 in $files2; do
      [ "$f1" = "$f2" ] && return 1
    done
  done
  return 0
}

# 获取下一个可启动的任务ID
scheduler_next_task() {
  for task_file in "$KANBAN_DIR"/tasks/TASK-*.json; do
    [ -f "$task_file" ] || continue
    local task_id=$(jq -r '.id' "$task_file")
    local task_status=$(jq -r '.status' "$task_file")
    if [ "$task_status" = "pending" ] && dependencies_met "$task_id"; then
      echo "$task_id"
      return
    fi
  done
}

# 启动任务
launch_task() {
  local task_id="$1"
  local now=$(date -u +%FT%TZ)
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"
  jq --arg t "$now" \
    '.status="executing" | .phase="execute" | .phase_lock="execute" | .entered_at=$t' \
    "$task_file" > "/tmp/${task_id}.tmp" \
    && mv "/tmp/${task_id}.tmp" "$task_file"
  scheduler_update_index
}

# 等待活跃任务完成
wait_for_task_completion() {
  local poll_interval="${1:-30}"
  while true; do
    local all_idle=true
    for task_file in "$KANBAN_DIR"/tasks/TASK-*.json; do
      [ -f "$task_file" ] || continue
      local s=$(jq -r '.status' "$task_file")
      case "$s" in executing|evaluating|planning) all_idle=false; break ;; esac
    done
    $all_idle && break
    sleep "$poll_interval"
  done
}

# 处理已完成任务
process_completed_tasks() {
  for task_file in "$KANBAN_DIR"/tasks/TASK-*.json; do
    [ -f "$task_file" ] || continue
    local task_id=$(jq -r '.id' "$task_file")
    local task_status=$(jq -r '.status' "$task_file")
    case "$task_status" in
      completed|archived|user_decision)
        local wt_path=$(jq -r '.worktree.path // ""' "$task_file")
        if [ -n "$wt_path" ] && [ -d "$wt_path" ]; then
          local trunk=$(jq -r '.worktree.base // "main"' "$task_file")
          local modified=$(cd "$wt_path" && git diff --name-only "$trunk" 2>/dev/null | head -50)
          if [ -n "$modified" ]; then
            jq --arg f "$modified" '.modified_files=($f | split("\n") | map(select(length>0)))' \
              "$task_file" > "/tmp/${task_id}.tmp" && mv "/tmp/${task_id}.tmp" "$task_file"
          fi
        fi
        ;;
    esac
  done
  scheduler_update_index
}

# 更新 index.json
scheduler_update_index() {
  local tasks_summary="[]"
  for task_file in "$KANBAN_DIR"/tasks/TASK-*.json; do
    [ -f "$task_file" ] || continue
    local summary=$(jq '{id, status, phase, iteration}' "$task_file")
    tasks_summary=$(echo "$tasks_summary" | jq --argjson s "$summary" '. + [$s]')
  done
  local project=$(jq -r '.project // "unknown"' "$KANBAN_DIR/config.json")
  local trunk=$(jq -r '.trunk // "main"' "$KANBAN_DIR/config.json")
  jq -n --arg p "$project" --arg t "$trunk" --argjson tasks "$tasks_summary" \
    '{project:$p, trunk:$t, tasks:$tasks}' > "$KANBAN_DIR/index.json"
}

# 调度器主循环
scheduler_run() {
  local max_parallel=$(jq -r '.scheduler.max_parallel // 3' "$KANBAN_DIR/config.json")
  local poll_interval=$(jq -r '.scheduler.poll_interval_seconds // 30' "$KANBAN_DIR/config.json")

  while has_pending_or_active_tasks; do
    local active=$(count_active_tasks)

    if [ "$active" -lt "$max_parallel" ]; then
      local next_task=$(scheduler_next_task)
      if [ -n "$next_task" ]; then
        echo "LAUNCH:$next_task"
      fi
    fi

    wait_for_task_completion "$poll_interval"
    process_completed_tasks
  done
  echo "ALL_DONE"
}

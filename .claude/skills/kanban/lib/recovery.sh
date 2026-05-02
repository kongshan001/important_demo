#!/usr/bin/env bash
# recovery.sh — 崩溃恢复 + 超时检测
# 依赖: jq

# zsh/bash glob 兼容
setopt null_glob 2>/dev/null || shopt -s nullglob 2>/dev/null || true

KANBAN_DIR=".kanban"

# 恢复任务 (从 history 中找到最后一个 completed 阶段)
recover_task() {
  local task_id="$1"
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"

  [ ! -f "$task_file" ] && { echo "ERROR: $task_id not found"; return 1; }

  local task_status=$(jq -r '.status' "$task_file")
  local phase_lock=$(jq -r '.phase_lock // ""' "$task_file")

  echo "=== Recovery: $task_id ==="
  echo "Current status: $task_status, phase: $phase_lock"

  # 找到最后一个 completed 的 history entry
  local last_completed=$(jq -r '[.history[] | select(.status=="completed")] | last.phase // "plan"' "$task_file")

  echo "Last completed phase: $last_completed"
  echo "Recovery plan: restart from $last_completed"

  # 设置恢复状态
  local now=$(date -u +%FT%TZ)
  local recovery_status="planning"
  [ "$last_completed" = "execute" ] && recovery_status="executing"
  [ "$last_completed" = "evaluate" ] && recovery_status="evaluating"

  jq --arg phase "$last_completed" \
     --arg lock "$last_completed" \
     --arg status "$recovery_status" \
     --arg now "$now" \
     '.phase=$phase | .phase_lock=$lock | .status=$status | .entered_at=$now |
      .history += [{"phase":"recovery", "status":"entered", "recovered_to":$phase, "entered_at":$now}]' \
    "$task_file" > "/tmp/${task_id}.tmp" \
    && mv "/tmp/${task_id}.tmp" "$task_file"

  echo "Recovered $task_id -> $last_completed"
}

# 超时检测 (事后检测)
recover_check_timeout() {
  local task_id="$1"
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"

  [ ! -f "$task_file" ] && return 0

  local phase=$(jq -r '.phase_lock // ""' "$task_file")
  local entered=$(jq -r '.entered_at // ""' "$task_file")

  [ -z "$entered" ] || [ "$entered" = "null" ] && return 0

  local limit=$(jq -r ".timeout.${phase}_seconds // 300" "$KANBAN_DIR/config.json")
  local now=$(date -u +%s)

  # 解析 ISO 时间戳 (macOS 兼容)
  local entered_ts=$(date -j -f "%Y-%m-%dT%H:%M:%SZ" "$entered" +%s 2>/dev/null || echo "$now")
  local elapsed=$(( now - entered_ts ))

  if [ "$elapsed" -gt "$limit" ]; then
    local now_iso=$(date -u +%FT%TZ)
    jq --arg now "$now_iso" --argjson elapsed "$elapsed" --argjson limit "$limit" \
      '.status="timeout" | .timeout_at=$now | .timeout_elapsed=$elapsed | .timeout_limit=$limit' \
      "$task_file" > "/tmp/${task_id}.tmp" \
      && mv "/tmp/${task_id}.tmp" "$task_file"
    echo "TIMEOUT: $task_id ($elapsed > $limit seconds in $phase)"
    return 1
  fi
  return 0
}

# 列出所有可能中断的任务
recover_list_interrupted() {
  echo "=== Potentially Interrupted Tasks ==="
  for task_file in "$KANBAN_DIR"/tasks/TASK-*.json; do
    [ -f "$task_file" ] || continue
    local id=$(jq -r '.id' "$task_file")
    local task_status=$(jq -r '.status' "$task_file")
    case "$task_status" in
      executing|evaluating|planning)
        echo "  $id ($task_status)"
        recover_check_timeout "$id"
        ;;
    esac
  done
}

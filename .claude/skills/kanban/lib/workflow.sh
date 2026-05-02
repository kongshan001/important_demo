#!/usr/bin/env bash
# workflow.sh — FSM 状态机
# 依赖: guard.sh, kanban.sh

# zsh/bash glob 兼容
setopt null_glob 2>/dev/null || shopt -s nullglob 2>/dev/null || true

KANBAN_DIR=".kanban"

# 加载配置
workflow_load_config() {
  if [ -f "$KANBAN_DIR/workflow.json" ]; then
    MAX_ITERATIONS=$(jq -r '.self_improve.max_iterations // 6' "$KANBAN_DIR/workflow.json")
    PASS_THRESHOLD=$(jq -r '.phases[2].pass_threshold // 9.0' "$KANBAN_DIR/workflow.json")
  fi
  if [ -f "$KANBAN_DIR/config.json" ]; then
    TIMEOUT_PLAN=$(jq -r '.timeout.plan_seconds // 300' "$KANBAN_DIR/config.json")
    TIMEOUT_EXECUTE=$(jq -r '.timeout.execute_seconds // 600' "$KANBAN_DIR/config.json")
    TIMEOUT_EVALUATE=$(jq -r '.timeout.evaluate_seconds // 300' "$KANBAN_DIR/config.json")
  fi
}

# 阶段转换 (核心函数)
workflow_transition() {
  local task_id="$1"
  local to_phase="$2"
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"

  [ ! -f "$task_file" ] && { echo "ERROR: $task_id not found"; return 1; }

  local from_phase=$(jq -r '.phase_lock // ""' "$task_file")
  local now=$(date -u +%FT%TZ)

  # Guard 检查
  local result=$(guard_check "$task_id" "$from_phase" "$to_phase")
  if [ "$result" != "PASS" ]; then
    echo "GUARD BLOCKED: $result"
    return 1
  fi

  # 更新 task JSON
  local task_status="$to_phase"
  [ "$to_phase" = "plan" ] && task_status="planning"
  [ "$to_phase" = "execute" ] && task_status="executing"
  [ "$to_phase" = "evaluate" ] && task_status="evaluating"

  # 首次进入 plan 时递增 iteration (0 -> 1)
  local jq_extra=""
  local cur_iter=$(jq -r '.iteration' "$task_file")
  if [ "$to_phase" = "plan" ] && [ "$cur_iter" = "0" ]; then
    jq_extra='.iteration=1 | '
    mkdir -p "$KANBAN_DIR/reports/${task_id}/iteration-1"
  fi

  jq --arg phase "$to_phase" \
     --arg lock "$to_phase" \
     --arg status "$task_status" \
     --arg now "$now" \
     "${jq_extra}.phase=\$phase | .phase_lock=\$lock | .status=\$status | .entered_at=\$now |
      .history += [{\"phase\":\$phase, \"status\":\"entered\", \"entered_at\":\$now}]" \
    "$task_file" > "/tmp/${task_id}.tmp" \
    && mv "/tmp/${task_id}.tmp" "$task_file"

  _update_index
  echo "Transitioned: $from_phase -> $to_phase"
  return 0
}

# 完成当前阶段 (标记 completed, 记录退出时间)
workflow_complete_phase() {
  local task_id="$1"
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"
  local now=$(date -u +%FT%TZ)

  # 更新最后一条 history 的状态
  local hist_len=$(jq '.history | length' "$task_file")
  local last_idx=$((hist_len - 1))
  jq --arg now "$now" --argjson idx "$last_idx" \
    '.history[$idx].status="completed" | .history[$idx].exited_at=$now' \
    "$task_file" > "/tmp/${task_id}.tmp" \
    && mv "/tmp/${task_id}.tmp" "$task_file"
}

# 自迭代判断
workflow_self_improve_check() {
  local task_id="$1"
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"

  local iteration=$(jq -r '.iteration' "$task_file")
  workflow_load_config

  # 检查是否全部通过
  local all_pass=true
  for role in code_reviewer qa pm designer; do
    local score=$(jq -r ".scores.${role}.score // 0" "$task_file")
    if [ "$(echo "$score < $PASS_THRESHOLD" | bc 2>/dev/null || echo 1)" = "1" ]; then
      all_pass=false
      break
    fi
  done

  if [ "$all_pass" = "true" ]; then
    echo "all_pass"
    return 0
  fi

  # 检查是否达到最大轮次
  if [ "$iteration" -ge "$MAX_ITERATIONS" ]; then
    echo "max_reached"
    return 0
  fi

  # 判断热迭代 vs 全量迭代
  local has_arch_issues=false
  local arch=$(jq -r '.scores.code_reviewer.report_architecture_issues // ""' "$task_file")
  [ -n "$arch" ] && [ "$arch" != "null" ] && [ "$arch" != "[]" ] && has_arch_issues=true

  # 检查最低分
  local min_score=10
  for role in code_reviewer qa pm designer; do
    local s=$(jq -r ".scores.${role}.score // 0" "$task_file")
    [ "$(echo "$s < $min_score" | bc 2>/dev/null || echo 0)" = "1" ] && min_score=$s
  done

  # 热迭代条件: 最低分 >= 7.0 且无架构问题 且 Plan 产物仍有效
  if [ "$has_arch_issues" = "false" ] && [ "$(echo "$min_score >= 7.0" | bc 2>/dev/null || echo 0)" = "1" ]; then
    # 检查 Plan 产物是否仍有效
    local iter=$iteration
    local plan_dir="$KANBAN_DIR/reports/${task_id}/iteration-${iter}"
    if [ -f "${plan_dir}/requirements.md" ] && [ -f "${plan_dir}/task_breakdown.json" ]; then
      echo "hot"
      return 0
    fi
  fi

  echo "full"
  return 0
}

# 执行迭代
workflow_start_iteration() {
  local task_id="$1"
  local type="$2"  # hot 或 full
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"

  local iteration=$(jq -r '.iteration' "$task_file")
  local new_iter=$((iteration + 1))
  local now=$(date -u +%FT%TZ)

  # 递增 iteration
  jq --argjson iter "$new_iter" --arg now "$now" --arg type "$type" \
    '.iteration=$iter | .updated_at=$now | .history += [{"phase":"self_improve", "iteration":$iter, "type":$type, "entered_at":$now}]' \
    "$task_file" > "/tmp/${task_id}.tmp" \
    && mv "/tmp/${task_id}.tmp" "$task_file"

  # 创建新一轮的 report 目录
  mkdir -p "$KANBAN_DIR/reports/${task_id}/iteration-${new_iter}"

  # 根据类型设置下一个阶段
  local next_phase="plan"
  [ "$type" = "hot" ] && next_phase="execute"

  echo "Starting iteration $new_iter ($type) -> $next_phase"
}

# === 内部函数 ===
_update_index() {
  if type kanban_update_task >/dev/null 2>&1; then
    # kanban.sh 已加载, 用它的 _update_index
    return 0
  fi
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

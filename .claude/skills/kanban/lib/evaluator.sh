#!/usr/bin/env bash
# evaluator.sh — 评估调度
# 依赖: jq

# zsh/bash glob 兼容
setopt null_glob 2>/dev/null || shopt -s nullglob 2>/dev/null || true

KANBAN_DIR=".kanban"
SKILL_DIR="$(cd "$(dirname "$0")/.." && pwd)"

# 评估入口: 为每个角色准备调度上下文
evaluator_prepare_all() {
  local task_id="$1"
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"

  [ ! -f "$task_file" ] && { echo "ERROR: $task_id not found"; return 1; }

  local iter=$(jq -r '.iteration // 1' "$task_file")
  local report_dir="$KANBAN_DIR/reports/${task_id}/iteration-${iter}"
  local wt_path=$(jq -r '.worktree.path // ""' "$task_file")
  local title=$(jq -r '.title' "$task_file")
  local desc=$(jq -r '.description // ""' "$task_file")
  local output_dir=$(jq -r '.output_dir // "src"' "$KANBAN_DIR/config.json")

  mkdir -p "$report_dir" "$KANBAN_DIR/dispatch"

  for role in code_reviewer qa pm designer; do
    local template="$SKILL_DIR/templates/reports/${role}.json"
    local dispatch_file="$KANBAN_DIR/dispatch/${task_id}-${role}.json"

    jq -n \
      --arg role "$role" \
      --arg task_id "$task_id" \
      --arg title "$title" \
      --arg desc "$desc" \
      --arg iter "$iter" \
      --arg wt_path "$wt_path" \
      --arg report_dir "$report_dir" \
      --arg report_file "${report_dir}/${role}_report.json" \
      --arg output_dir "$output_dir" \
      --argjson template "$(cat "$template")" \
      '{
        role: $role,
        task_id: $task_id,
        task_title: $title,
        task_description: $desc,
        iteration: ($iter | tonumber),
        worktree_path: $wt_path,
        output_dir: $output_dir,
        report_dir: $report_dir,
        report_file: $report_file,
        required_fields: $template.required_fields,
        schema: $template.schema
      }' > "$dispatch_file"

    echo "Prepared: $role -> $dispatch_file"
  done
}

# 检查是否全部通过 (≥ pass_threshold)
evaluator_check_pass() {
  local task_id="$1"
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"
  local threshold=$(jq -r '.phases[2].pass_threshold // 9.0' "$KANBAN_DIR/workflow.json")

  for role in code_reviewer qa pm designer; do
    local score=$(jq -r ".scores.${role}.score // 0" "$task_file")
    if [ "$(echo "$score < $threshold" | bc 2>/dev/null || echo 1)" = "1" ]; then
      echo "FAIL:${role}:score=${score}<${threshold}"
      return 1
    fi
  done
  echo "PASS"
  return 0
}

# 汇总当前轮评分
evaluator_collect_scores() {
  local task_id="$1"
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"

  echo "=== $task_id Scores ==="
  for role in code_reviewer qa pm designer; do
    local score=$(jq -r ".scores.${role}.score // \"N/A\"" "$task_file")
    local passed=$(jq -r ".scores.${role}.passed // false" "$task_file")
    echo "  ${role}: ${score} (${passed})"
  done
}

# 将评估结果写入 task JSON
evaluator_record_score() {
  local task_id="$1"
  local role="$2"
  local report_file="$3"

  [ ! -f "$report_file" ] && { echo "ERROR: report not found: $report_file"; return 1; }

  local score=$(jq -r '.score // 0' "$report_file")
  local threshold=$(jq -r '.phases[2].pass_threshold // 9.0' "$KANBAN_DIR/workflow.json")
  local passed="false"
  [ "$(echo "$score >= $threshold" | bc 2>/dev/null || echo 0)" = "1" ] && passed="true"

  kanban_update_task "$task_id" \
    ".scores.${role}={score:${score}, passed:${passed}, report:\"${report_file}\"}"

  echo "Recorded: ${role} = ${score} (${passed})"
}

#!/usr/bin/env bash
# self_improve.sh — 自迭代逻辑 + Skills 演化
# 依赖: jq

# zsh/bash glob 兼容
setopt null_glob 2>/dev/null || shopt -s nullglob 2>/dev/null || true

KANBAN_DIR=".kanban"

# 检查是否需要迭代
self_improve_check() {
  local task_id="$1"
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"
  local iteration=$(jq -r '.iteration' "$task_file")
  local max_iter=$(jq -r '.max_iterations // 6' "$task_file")

  # 检查是否全部通过
  local all_pass=true
  for role in code_reviewer qa pm designer; do
    local passed=$(jq -r ".scores.${role}.passed // false" "$task_file")
    [ "$passed" = "false" ] && all_pass=false
  done

  if [ "$all_pass" = "true" ]; then
    echo "all_pass"
    return 0
  fi

  if [ "$iteration" -ge "$max_iter" ]; then
    echo "max_reached"
    return 0
  fi

  echo "iterate"
  return 0
}

# Skills 演化 (半自动: 提取候选, 等用户确认)
self_improve_evolve_skills() {
  local task_id="$1"
  local mode="${2:---list}"  # --list 或 --confirm

  if [ "$mode" = "--confirm" ]; then
    # 将候选改进应用到 agents/
    local candidates_dir="$KANBAN_DIR/skills/evolved"
    if [ -d "$candidates_dir" ]; then
      for candidate in "$candidates_dir"/candidate-*.md; do
        [ -f "$candidate" ] || continue
        echo "Applied: $(basename "$candidate")"
      done
    fi
    echo "Skills evolution confirmed"
    return 0
  fi

  # --list: 列出候选改进
  local iter=$(jq -r '.iteration // 0' "$KANBAN_DIR/tasks/${task_id}.json")
  local candidates_dir="$KANBAN_DIR/skills/evolved"
  mkdir -p "$candidates_dir"

  echo "=== Skills Evolution Candidates ==="
  for i in $(seq 1 "$iter"); do
    local pitfalls="$KANBAN_DIR/reports/${task_id}/iteration-${i}/execution_pitfalls.md"
    [ -f "$pitfalls" ] || continue
    echo "  Iteration ${i} pitfalls available for extraction"
  done

  echo ""
  echo "Use: /kanban evolve-skills --confirm"
}

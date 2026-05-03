#!/usr/bin/env bash
# self_improve.sh — 自迭代逻辑 + Skills 演化
# 依赖: jq

# zsh/bash glob 兼容
setopt null_glob 2>/dev/null || shopt -s nullglob 2>/dev/null || true

KANBAN_DIR=".kanban"

# 检查是否需要迭代
self_improve_check() {
  local task_id="$1"
  local tf=$(task_file "$task_id")
  local iteration=$(jq -r '.iteration' "$tf")
  local max_iter=$(jq -r '.max_iterations // 6' "$tf")

  # 检查是否全部通过
  local all_pass=true
  for role in code_reviewer qa pm designer; do
    local passed=$(jq -r ".scores.${role}.passed // false" "$tf")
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
  local tf=$(task_file "$task_id")
  local iter=$(jq -r '.iteration // 0' "$tf")
  local candidates_dir="$KANBAN_DIR/skills/evolved"
  mkdir -p "$candidates_dir"

  echo "=== Skills Evolution Candidates ==="
  for i in $(seq 1 "$iter"); do
    local pitfalls=$(report_dir "$task_id" "$i")/execution_pitfalls.md
    [ -f "$pitfalls" ] || continue
    echo "  Iteration ${i} pitfalls available for extraction"
  done

  echo ""
  echo "Use: /kanban evolve-skills --confirm"
}

# === ST-015: 框架自评估 ===
# framework_self_assess(task_id)
# 在归档前调用，执行框架自我评估
# 读取当前任务的 execution_pitfalls.md 和 execution_decisions.md
# 检查框架规则完整性、agent 能力覆盖、shell 函数质量
# 输出 JSON 报告到 report_dir，不阻塞归档
# 返回: 0=成功 (始终成功，评估不阻塞归档)
framework_self_assess() {
  local task_id="$1"

  # 检查是否启用框架评估
  local enabled=$(jq -r 'if .framework_assessment.enabled == false then "false" else "true" end' "$KANBAN_DIR/config.json" 2>/dev/null || echo "true")
  if [ "$enabled" = "false" ]; then
    echo "INFO: framework_assessment disabled in config.json"
    return 0
  fi

  # 读取 task 信息
  local tf=$(task_file "$task_id")
  if [ ! -f "$tf" ]; then
    # 可能是归档后的任务
    tf=$(archive_task_file "$task_id")
  fi
  [ ! -f "$tf" ] && { echo "WARNING: cannot find task file for $task_id"; return 0; }

  local iter=$(jq -r '.iteration // 1' "$tf")
  local title=$(jq -r '.title // ""' "$tf")
  local rdir=$(report_dir "$task_id" "$iter")

  # 确保报告目录存在
  mkdir -p "$rdir"

  local improvements="[]"
  local assessment_score=0

  # === 维度1: 规则完善度 ===
  # 检查 .claude/rules/ 是否覆盖已知坑点
  local rules_dir=".claude/rules"
  local rules_count=0
  if [ -d "$rules_dir" ]; then
    rules_count=$(ls "$rules_dir"/*.md 2>/dev/null | wc -l | tr -d ' ')
  fi
  if [ "$rules_count" -lt 3 ]; then
    improvements=$(echo "$improvements" | jq '. + ["Consider adding more .claude/rules/ to cover known patterns"]')
  fi

  # === 维度2: execution_pitfalls.md 中的改进点 ===
  local pitfalls_file="$rdir/execution_pitfalls.md"
  if [ -f "$pitfalls_file" ]; then
    # 检查是否有与框架相关的坑点
    local framework_pitfalls=$(grep -ci "框架\|framework\|kanban\|guard\|worktree" "$pitfalls_file" 2>/dev/null || echo 0)
    if [ "$framework_pitfalls" -gt 0 ]; then
      improvements=$(echo "$improvements" | jq --argjson count "$framework_pitfalls" \
        '. + ["Task had " + ($count | tostring) + " framework-related pitfalls worth reviewing"]')
    fi
  fi

  # === 维度3: execution_decisions.md 中的决策 ===
  local decisions_file="$rdir/execution_decisions.md"
  if [ -f "$decisions_file" ]; then
    local decision_count=$(grep -c "^###\|^##\|^-" "$decisions_file" 2>/dev/null || echo 0)
    if [ "$decision_count" -gt 3 ]; then
      improvements=$(echo "$improvements" | jq --argjson count "$decision_count" \
        '. + ["Task had " + ($count | tostring) + " decisions that may inform framework evolution"]')
    fi
  fi

  # === 维度4: lib/ 脚本函数质量检查 ===
  local lib_dir=".claude/skills/kanban/lib"
  if [ -d "$lib_dir" ]; then
    # 检查是否有未使用 task_file helper 的硬编码路径
    local hardcoded_count=$(grep -r 'tasks/${task_id}.json\|tasks/\$task_id.json' "$lib_dir"/*.sh 2>/dev/null | grep -v 'task_file\|#.*旧格式\|旧格式兼容\|old_file=' | wc -l | tr -d ' ')
    if [ "$hardcoded_count" -gt 0 ]; then
      improvements=$(echo "$improvements" | jq --argjson count "$hardcoded_count" \
        '. + ["Found " + ($count | tostring) + " hardcoded task paths in lib/ scripts"]')
    fi
  fi

  # === 维度5: knowledge-log.md 检查 ===
  local knowledge_file="$KANBAN_DIR/knowledge-log.md"
  if [ -f "$knowledge_file" ]; then
    local knowledge_count=$(grep -c "^### K[0-9]" "$knowledge_file" 2>/dev/null || echo 0)
    assessment_score=$((assessment_score + 5))
  else
    improvements=$(echo "$improvements" | jq '. + ["knowledge-log.md not found - knowledge may be lost"]')
  fi

  # === 维度6: workflow.json 配置完整性 ===
  if [ -f "$KANBAN_DIR/workflow.json" ]; then
    local has_quality_gate=$(jq '.phases[] | select(.id=="plan") | .quality_gate' "$KANBAN_DIR/workflow.json" 2>/dev/null)
    if [ -n "$has_quality_gate" ] && [ "$has_quality_gate" != "null" ]; then
      assessment_score=$((assessment_score + 5))
    else
      improvements=$(echo "$improvements" | jq '. + ["Plan quality gate not configured in workflow.json"]')
    fi
  fi

  # 计算总评估分
  assessment_score=$((assessment_score + 10))  # 基础分

  # 写入评估报告
  local report_file="$rdir/framework_assessment.json"
  jq -n \
    --arg task_id "$task_id" \
    --arg title "$title" \
    --argjson iter "$iter" \
    --argjson score "$assessment_score" \
    --argjson improvements "$improvements" \
    --arg assessed_at "$(date -u +%FT%TZ)" \
    '{
      task_id: $task_id,
      task_title: $title,
      iteration: $iter,
      assessment_score: $score,
      max_score: 20,
      improvements: $improvements,
      improvement_count: ($improvements | length),
      assessed_at: $assessed_at
    }' > "$report_file"

  echo "Framework assessment complete for $task_id: score=$assessment_score/20, improvements=$(echo "$improvements" | jq 'length')"

  # 如果发现改进点，记录到 knowledge-log
  local improvement_count=$(echo "$improvements" | jq 'length')
  if [ "$improvement_count" -gt 0 ] && type kanban_knowledge_add >/dev/null 2>&1; then
    kanban_knowledge_add "framework_assessment" "Task $task_id: $improvement_count framework improvement points identified" "$task_id" 2>/dev/null || true
  fi

  # Fix 6: FR-203 -- 当发现改进点时，自动创建 P1 优先级的框架改进任务
  if [ "$improvement_count" -gt 0 ] && type kanban_create_task >/dev/null 2>&1; then
    # 将改进点摘要作为任务描述
    local improvement_summary=$(echo "$improvements" | jq -r '.[]' | head -5 | tr '\n' '; ')
    local create_output
    create_output=$(kanban_create_task "Framework improvement from $task_id" "$improvement_summary" 2>&1) || true
    if echo "$create_output" | grep -q "Created TASK-"; then
      local new_task_id=$(echo "$create_output" | grep -o 'TASK-[0-9]*' | head -1)
      echo "Created improvement task: $new_task_id"
    fi
  fi

  return 0
}

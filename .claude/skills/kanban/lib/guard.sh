#!/usr/bin/env bash
# guard.sh — 三层流程约束检查 (Bash 3.2 兼容, 不使用 declare -A)
# 依赖: jq

# zsh/bash glob 兼容
setopt null_glob 2>/dev/null || shopt -s nullglob 2>/dev/null || true

KANBAN_DIR=".kanban"

# === 层1: Phase Gate — 合法阶段转换表 (case 语句替代 declare -A) ===
guard_check_transition() {
  local from="$1" to="$2"

  # 向后兼容: 检查 retrospective 阶段是否存在于 workflow.json
  local has_retrospective=false
  if [ -f "$KANBAN_DIR/workflow.json" ]; then
    local phase_ids=$(jq -r '.phases[].id' "$KANBAN_DIR/workflow.json" 2>/dev/null)
    echo "$phase_ids" | grep -qx "retrospective" && has_retrospective=true
  fi

  case "$from" in
    plan)         [ "$to" = "execute" ] && return 0 ;;
    execute)      [ "$to" = "evaluate" ] && return 0 ;;
    evaluate)
      # 新配置: evaluate -> retrospective
      # 旧配置(无 retrospective): evaluate -> user_decision 保持兼容
      case "$to" in
        plan|execute|archive) return 0 ;;
        retrospective) [ "$has_retrospective" = "true" ] && return 0 ;;
        user_decision) [ "$has_retrospective" = "false" ] && return 0 ;;
      esac
      ;;
    retrospective)
      # retrospective 只能转到 user_decision
      case "$to" in
        user_decision) return 0 ;;
        plan|execute) return 0 ;;  # 允许从 retrospective 回退到迭代
      esac
      ;;
    user_decision) case "$to" in archive|plan|execute) return 0 ;; esac ;;
    "")           [ "$to" = "plan" ] && return 0 ;;  # 初始状态
  esac
  return 1
}

# === 层2: Artifact Guard — 必需产物检查 ===
guard_check_artifacts() {
  local task_id="$1" phase="$2"
  local iter=$(jq -r '.iteration // 1' "$KANBAN_DIR/tasks/${task_id}.json")
  local report_dir="$KANBAN_DIR/reports/${task_id}/iteration-${iter}"
  local missing=""

  case "$phase" in
    plan)
      [ ! -f "${report_dir}/requirements.md" ] && missing="${missing} requirements.md"
      [ ! -f "${report_dir}/task_breakdown.json" ] && missing="${missing} task_breakdown.json"
      ;;
    execute)
      [ ! -f "${report_dir}/execution_summary.md" ] && missing="${missing} execution_summary.md"
      [ ! -f "${report_dir}/execution_pitfalls.md" ] && missing="${missing} execution_pitfalls.md"
      [ ! -f "${report_dir}/execution_decisions.md" ] && missing="${missing} execution_decisions.md"
      ;;
    evaluate)
      for role in code_reviewer qa pm designer; do
        [ ! -f "${report_dir}/${role}_report.json" ] && missing="${missing} ${role}_report.json"
      done
      ;;
    retrospective)
      [ ! -f "${report_dir}/retrospective.md" ] && missing="${missing} retrospective.md"
      ;;
  esac

  echo "$missing" | xargs
}

# === 层3: Score Validator — 评估报告完整性检查 ===
guard_check_evaluation() {
  local task_id="$1"
  local iter=$(jq -r '.iteration // 1' "$KANBAN_DIR/tasks/${task_id}.json")
  local report_dir="$KANBAN_DIR/reports/${task_id}/iteration-${iter}"

  for role in code_reviewer qa pm designer; do
    local report="${report_dir}/${role}_report.json"
    [ ! -f "$report" ] && echo "missing_report:${role}" && return 1

    # 评分必须存在
    local score=$(jq -r '.score // -1' "$report")
    [ "$score" = "null" ] || [ "$score" = "-1" ] && { echo "no_score:${role}"; return 1; }

    # 通用字段: improvements + risks
    local imp_len=$(jq '.improvements | length' "$report")
    local risk_len=$(jq '.risks | length' "$report")
    [ "$imp_len" = "0" ] 2>/dev/null && { echo "no_improvements:${role}"; return 1; }
    [ "$risk_len" = "0" ] 2>/dev/null && { echo "no_risks:${role}"; return 1; }

    # 角色特有字段
    case "$role" in
      code_reviewer)
        jq -e '.architecture_issues' "$report" >/dev/null 2>&1 || { echo "missing_role_field:architecture_issues:${role}"; return 1; }
        jq -e '.code_style_violations' "$report" >/dev/null 2>&1 || { echo "missing_role_field:code_style_violations:${role}"; return 1; }
        ;;
      qa)
        jq -e '.missing_tests' "$report" >/dev/null 2>&1 || { echo "missing_role_field:missing_tests:${role}"; return 1; }
        jq -e '.test_coverage' "$report" >/dev/null 2>&1 || { echo "missing_role_field:test_coverage:${role}"; return 1; }
        ;;
      pm)
        jq -e '.extended_requirements' "$report" >/dev/null 2>&1 || { echo "missing_role_field:extended_requirements:${role}"; return 1; }
        jq -e '.requirement_coverage' "$report" >/dev/null 2>&1 || { echo "missing_role_field:requirement_coverage:${role}"; return 1; }
        ;;
      designer)
        jq -e '.visual_score' "$report" >/dev/null 2>&1 || { echo "missing_role_field:visual_score:${role}"; return 1; }
        jq -e '.interaction_score' "$report" >/dev/null 2>&1 || { echo "missing_role_field:interaction_score:${role}"; return 1; }
        ;;
    esac
  done
  echo "PASS"
  return 0
}

# === 主入口: guard_check ===
# 输出: PASS 或 FAIL:<reason>:<detail>
# 返回: 0=通过, 1=不通过
guard_check() {
  local task_id="$1" from="$2" to="$3"
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"

  [ ! -f "$task_file" ] && { echo "FAIL:task_not_found:${task_id}"; return 1; }

  # 1. 阶段顺序合法性
  if ! guard_check_transition "$from" "$to"; then
    echo "FAIL:invalid_transition:${from}->${to}"
    return 1
  fi

  # 2. phase_lock 一致性 (from 为空时跳过，用于初始进入 plan)
  if [ -n "$from" ]; then
    local lock=$(jq -r '.phase_lock // ""' "$task_file")
    if [ "$lock" != "$from" ]; then
      echo "FAIL:phase_lock_mismatch:expected=${lock},got=${from}"
      return 1
    fi
  fi

  # 3. 必需产物检查 (from 为空时跳过，首次进入 plan 无前序产物)
  if [ -n "$from" ]; then
    local missing=$(guard_check_artifacts "$task_id" "$from")
    if [ -n "$missing" ]; then
      echo "FAIL:missing_artifacts:${missing}"
      return 1
    fi
  fi

  # 4. 评估阶段特殊检查
  if [ "$from" = "evaluate" ]; then
    local eval_result=$(guard_check_evaluation "$task_id")
    if [ "$eval_result" != "PASS" ]; then
      echo "FAIL:evaluation:${eval_result}"
      return 1
    fi
  fi

  echo "PASS"
  return 0
}

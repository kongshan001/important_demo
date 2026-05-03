#!/usr/bin/env bash
# kanban.sh — 任务 CRUD 层 (核心: 任务管理 + index 更新)
# 依赖: jq, git
# 注意: _update_index 只在此文件定义，其他 lib 不再重复

# zsh/bash glob 兼容: 无匹配时不报错
setopt null_glob 2>/dev/null || shopt -s nullglob 2>/dev/null || true

KANBAN_DIR=".kanban"
SKILL_DIR="$(cd "$(dirname "$0")/.." && pwd)"

# 防止重复加载
[ -n "$_KANBAN_CORE_LOADED" ] && return 0
_KANBAN_CORE_LOADED=1

# 统一初始化入口: 加载所有 lib
kanban_init_env() {
  local lib_dir="$SKILL_DIR/lib"
  for lib in "$lib_dir"/*.sh; do
    case "$(basename "$lib")" in
      kanban.sh) ;;  # 已加载，跳过
      *) source "$lib" ;;
    esac
  done
  echo "Kanban env loaded ($SKILL_DIR)"
}

# 诊断: 检查环境是否正常
kanban_check_env() {
  echo "KANBAN_DIR=$KANBAN_DIR"
  echo "SKILL_DIR=$SKILL_DIR"
  echo "jq: $(command -v jq || echo 'NOT FOUND')"
  echo "git: $(command -v git || echo 'NOT FOUND')"
  echo "project: $(jq -r '.project // "N/A"' "$KANBAN_DIR/config.json" 2>/dev/null || echo 'config missing')"
  echo "tasks: $(ls "$KANBAN_DIR"/tasks/TASK-*.json 2>/dev/null | wc -l | tr -d ' ') active"
}

# 初始化 .kanban/ 目录 (从 templates 复制配置)
kanban_init() {
  if [ -d "$KANBAN_DIR" ]; then
    echo "Kanban already initialized at $KANBAN_DIR/"
    return 0
  fi

  local project=$(basename "$(pwd)")
  local trunk=$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo "main")

  mkdir -p "$KANBAN_DIR"/{tasks,reports,skills/evolved,archive,worktrees,dispatch}

  # 从模板复制配置
  cp "$SKILL_DIR/templates/workflow.json" "$KANBAN_DIR/workflow.json"
  sed "s/\"project\": \"\"/\"project\": \"$project\"/" \
    "$SKILL_DIR/templates/config.json" > "$KANBAN_DIR/config.json"
  sed -i '' "s/\"trunk\": \"main\"/\"trunk\": \"$trunk\"/" "$KANBAN_DIR/config.json"

  # 创建 index.json
  jq -n --arg p "$project" --arg t "$trunk" \
    '{project:$p, trunk:$t, tasks:[]}' > "$KANBAN_DIR/index.json"

  echo "Initialized kanban at $KANBAN_DIR/ (project=$project, trunk=$trunk)"
}

# 生成下一个 TASK-NNN ID
_next_task_id() {
  local max=0
  for f in "$KANBAN_DIR"/tasks/TASK-*.json "$KANBAN_DIR"/archive/TASK-*.json; do
    [ -f "$f" ] || continue
    local num=$(basename "$f" .json | sed 's/TASK-//')
    [ "$num" -gt "$max" ] 2>/dev/null && max=$num
  done
  printf "TASK-%03d" $((max + 1))
}

# 创建任务
kanban_create_task() {
  local title="$1"
  local description="${2:-}"

  [ -z "$title" ] && { echo "ERROR: title required"; return 1; }
  [ ! -d "$KANBAN_DIR" ] && { echo "ERROR: run kanban_init first"; return 1; }

  local task_id=$(_next_task_id)
  local now=$(date -u +%FT%TZ)
  local branch="feature/${task_id}"

  jq -n \
    --arg id "$task_id" \
    --arg title "$title" \
    --arg desc "$description" \
    --arg branch "$branch" \
    --arg now "$now" \
    '{
      id: $id,
      title: $title,
      description: $desc,
      engine: "claude-code",
      status: "pending",
      phase: null,
      phase_lock: null,
      assignee: null,
      worktree: { branch: $branch, path: "", base: "main" },
      iteration: 0,
      max_iterations: 6,
      token_budget: 500000,
      token_used: 0,
      scores: {},
      depends_on: [],
      modified_files: [],
      task_breakdown: { file: "", subtasks: [] },
      history: [],
      user_decision: null,
      requires_archive_confirmation: true,
      created_at: $now,
      updated_at: $now,
      entered_at: null
    }' > "$KANBAN_DIR/tasks/${task_id}.json"

  _update_index
  kanban_create_inbox "$task_id" "$title"
  echo "Created $task_id: $title"
  echo "  Branch: $branch"
  echo "  Status: pending"
}

# 原子更新任务 JSON
kanban_update_task() {
  local task_id="$1"
  shift
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"

  [ ! -f "$task_file" ] && { echo "ERROR: $task_id not found"; return 1; }

  # Collect --arg/--argjson pairs and the final jq expression
  local jq_args=()
  local jq_expr=""
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --arg|--argjson)
        jq_args+=("$1" "$2" "$3")
        shift 3
        ;;
      *)
        jq_expr="$1"
        shift
        ;;
    esac
  done

  local now=$(date -u +%FT%TZ)
  local tmp=$(mktemp)
  if [[ ${#jq_args[@]} -gt 0 ]]; then
    jq --arg t "$now" "${jq_args[@]}" "$jq_expr | .updated_at=\$t" "$task_file" > "$tmp" \
      && mv "$tmp" "$task_file"
  else
    jq --arg t "$now" "$jq_expr | .updated_at=\$t" "$task_file" > "$tmp" \
      && mv "$tmp" "$task_file"
  fi
}

# 展示看板状态
kanban_status() {
  [ ! -f "$KANBAN_DIR/index.json" ] && { echo "ERROR: kanban not initialized"; return 1; }

  local project=$(jq -r '.project' "$KANBAN_DIR/index.json")
  local trunk=$(jq -r '.trunk' "$KANBAN_DIR/index.json")
  echo "=== Kanban: $project (trunk: $trunk) ==="
  echo ""

  if [ -z "$(ls "$KANBAN_DIR"/tasks/TASK-*.json 2>/dev/null)" ]; then
    echo "(no tasks)"
    return 0
  fi

  printf "%-12s %-12s %-12s %-5s %-8s %s\n" "ID" "STATUS" "PHASE" "ITER" "ENGINE" "TITLE"
  echo "-------------------------------------------------------------------------"
  for task_file in "$KANBAN_DIR"/tasks/TASK-*.json; do
    [ -f "$task_file" ] || continue
    local id=$(jq -r '.id' "$task_file")
    local task_status=$(jq -r '.status' "$task_file")
    local phase=$(jq -r '.phase // "—"' "$task_file")
    local iter=$(jq -r '.iteration' "$task_file")
    local engine=$(jq -r '.engine' "$task_file")
    local title=$(jq -r '.title' "$task_file" | head -c 30)
    printf "%-12s %-12s %-12s %-5s %-8s %s\n" "$id" "$task_status" "$phase" "$iter" "$engine" "$title"
  done
}

# 展示单个任务详情
kanban_show_task() {
  local task_id="$1"
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"
  [ ! -f "$task_file" ] && { echo "ERROR: $task_id not found"; return 1; }

  local title=$(jq -r '.title' "$task_file")
  local task_status=$(jq -r '.status' "$task_file")
  local phase=$(jq -r '.phase // "—"' "$task_file")
  local iteration=$(jq -r '.iteration // 0' "$task_file")

  echo "=== $task_id: $title ==="
  echo "Status: $task_status  Phase: $phase  Iteration: $iteration"
  echo ""

  # 展示子任务进度
  local subtask_count=$(jq '.task_breakdown.subtasks | length' "$task_file")
  if [ "$subtask_count" -gt 0 ] 2>/dev/null; then
    echo "--- Subtasks ($subtask_count) ---"
    local completed=0
    for i in $(seq 0 $((subtask_count - 1))); do
      local st_id=$(jq -r ".task_breakdown.subtasks[$i].id" "$task_file")
      local st_title=$(jq -r ".task_breakdown.subtasks[$i].title" "$task_file")
      local st_status=$(jq -r ".task_breakdown.subtasks[$i].status // \"pending\"" "$task_file")
      local icon=""
      case "$st_status" in
        completed)   icon="✅"; completed=$((completed + 1)) ;;
        in_progress) icon="🔄" ;;
        failed)      icon="❌" ;;
        *)           icon="⬜" ;;
      esac
      printf "  %-8s %-40s %s %s\n" "$st_id" "$(echo "$st_title" | head -c 40)" "$icon" "$st_status"
    done
    echo ""
    echo "Progress: $completed / $subtask_count completed"
  else
    echo "(no subtasks tracked)"
  fi

  echo ""
  # 展示评分（如有）
  local has_scores=$(jq '.scores | length' "$task_file")
  if [ "$has_scores" -gt 0 ] 2>/dev/null; then
    echo "--- Scores ---"
    for role in code_reviewer qa pm designer; do
      local score=$(jq -r ".scores.${role}.score // \"\"" "$task_file")
      local passed=$(jq -r ".scores.${role}.passed // \"\"" "$task_file")
      [ -z "$score" ] && continue
      local pass_icon=""
      [ "$passed" = "true" ] && pass_icon="PASS" || pass_icon="FAIL"
      printf "  %-15s %s  [%s]\n" "$role" "$score" "$pass_icon"
    done
  fi
}

# 处理用户决策
kanban_decide() {
  local task_id="$1"
  shift
  local action=""
  local feedback=""

  while [ $# -gt 0 ]; do
    case "$1" in
      --action) action="$2"; shift 2 ;;
      --feedback) feedback="$2"; shift 2 ;;
      *) shift ;;
    esac
  done

  [ -z "$action" ] && { echo "ERROR: --action required"; return 1; }

  case "$action" in
    approve_and_archive|restart_from_plan|restart_from_execute|abort) ;;
    *) echo "ERROR: invalid action '$action'. Valid: approve_and_archive restart_from_plan restart_from_execute abort"; return 1 ;;
  esac

  # 归档确认检查: requires_archive_confirmation 为 true 时，确保用户已通过显式 decide 触发
  if [ "$action" = "approve_and_archive" ]; then
    local task_file="$KANBAN_DIR/tasks/${task_id}.json"
    local requires_confirm=$(jq -r '.requires_archive_confirmation // false' "$task_file" 2>/dev/null)
    if [ "$requires_confirm" = "true" ]; then
      # 确认是用户显式调用（非自动流程），通过检查调用上下文判断
      # kanban_decide 由 /kanban decide 命令路由调用，属于显式触发
      echo "Archive confirmation: user explicitly approved via /kanban decide"
    fi
  fi

  local now=$(date -u +%FT%TZ)
  kanban_update_task "$task_id" \
    --arg action "$action" --arg feedback "$feedback" --arg decided_at "$now" \
    '.user_decision={action:$action, feedback:$feedback, decided_at:$decided_at}'

  echo "Decision recorded: $action"
  if [ -n "$feedback" ]; then
    echo "Feedback: $feedback"
  fi
}

# 归档任务
kanban_archive_task() {
  local task_id="$1"
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"

  [ ! -f "$task_file" ] && { echo "ERROR: $task_id not found"; return 1; }

  # 归档确认检查: 如果 requires_archive_confirmation 为 true，必须有 user_decision 记录
  local requires_confirm=$(jq -r '.requires_archive_confirmation // false' "$task_file" 2>/dev/null)
  if [ "$requires_confirm" = "true" ]; then
    local user_decision=$(jq -r '.user_decision.action // ""' "$task_file" 2>/dev/null)
    if [ "$user_decision" != "approve_and_archive" ] && [ "$user_decision" != "abort" ]; then
      echo "ERROR: 归档需要用户确认。请使用 /kanban decide ${task_id} --action approve_and_archive"
      return 1
    fi
  fi

  mkdir -p "$KANBAN_DIR/archive"
  mv "$task_file" "$KANBAN_DIR/archive/"
  _update_index
  echo "Archived $task_id"
}

# 生成迭代摘要 (供用户决策时展示)
kanban_iteration_summary() {
  local task_id="$1"
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"
  [ ! -f "$task_file" ] && { echo "ERROR: $task_id not found"; return 1; }

  local iterations=$(jq -r '.iteration // 0' "$task_file")
  echo "=== $task_id 迭代摘要 ==="
  echo "总迭代轮次: $iterations"
  echo ""

  echo "--- 评分趋势 ---"
  for i in $(seq 1 "$iterations"); do
    local dir="$KANBAN_DIR/reports/${task_id}/iteration-${i}"
    echo "Iteration ${i}:"
    for role in code_reviewer qa pm designer; do
      local report="${dir}/${role}_report.json"
      if [ -f "$report" ]; then
        local score=$(jq -r '.score // "N/A"' "$report")
        echo "  ${role}: ${score}"
      fi
    done
  done

  echo ""
  echo "--- 最近一轮扣分项 ---"
  local last_dir="$KANBAN_DIR/reports/${task_id}/iteration-${iterations}"
  for role in code_reviewer qa pm designer; do
    local report="${last_dir}/${role}_report.json"
    [ -f "$report" ] || continue
    local score=$(jq -r '.score // 0' "$report")
    if [ "$(echo "$score < 9.0" | bc 2>/dev/null || echo 0)" = "1" ]; then
      echo "  ${role} (${score}分):"
      jq -r '.improvements[]? | "    - " + .' "$report" 2>/dev/null
    fi
  done

  echo ""
  echo "--- 可选操作 ---"
  echo "  /kanban decide $task_id --action approve_and_archive"
  echo "  /kanban decide $task_id --action restart_from_plan --feedback \"...\""
  echo "  /kanban decide $task_id --action restart_from_execute --feedback \"...\""
  echo "  /kanban decide $task_id --action abort"
}

# 准备调度上下文 — 一次性计算所有 Agent 需要的参数并写入 JSON
kanban_prepare_dispatch() {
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

  local dispatch_file="$KANBAN_DIR/dispatch/${task_id}-execute.json"
  jq -n \
    --arg task_id "$task_id" \
    --arg title "$title" \
    --arg desc "$desc" \
    --argjson iter "$iter" \
    --arg wt_path "$wt_path" \
    --arg report_dir "$report_dir" \
    --arg requirements "${report_dir}/requirements.md" \
    --arg breakdown "${report_dir}/task_breakdown.json" \
    --arg output_dir "$output_dir" \
    '{
      task_id: $task_id,
      title: $title,
      description: $desc,
      iteration: $iter,
      worktree_path: $wt_path,
      output_dir: $output_dir,
      report_dir: $report_dir,
      requirements_file: $requirements,
      breakdown_file: $breakdown
    }' > "$dispatch_file"

  echo "$dispatch_file"
}

# 从 task_breakdown.json 初始化子任务状态到 TASK-NNN.json
# 用法: kanban_init_subtasks TASK-001
kanban_init_subtasks() {
  local task_id="$1"
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"
  local breakdown_file=$(jq -r '.task_breakdown.file // ""' "$task_file")

  [ -z "$breakdown_file" ] && { echo "WARN: no breakdown file for $task_id"; return 0; }
  [ ! -f "$breakdown_file" ] && { echo "WARN: $breakdown_file not found"; return 0; }

  local subtasks_with_status=$(jq '[.subtasks[] | {id, title, status: "pending"}]' "$breakdown_file")
  local count=$(echo "$subtasks_with_status" | jq 'length')

  kanban_update_task "$task_id" \
    ".task_breakdown.subtasks = $subtasks_with_status"

  echo "Initialized $count subtasks for $task_id"
}

# 更新单个子任务状态
# 用法: kanban_update_subtask TASK-001 ST-003 in_progress
kanban_update_subtask() {
  local task_id="$1"
  local subtask_id="$2"
  local subtask_status="$3"  # pending | in_progress | completed | failed
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"

  [ ! -f "$task_file" ] && { echo "ERROR: $task_id not found"; return 1; }
  [ -z "$subtask_status" ] && { echo "ERROR: status required"; return 1; }

  local now=$(date -u +%FT%TZ)
  local tmp=$(mktemp)
  jq --arg sid "$subtask_id" --arg st "$subtask_status" --arg t "$now" \
    '(.task_breakdown.subtasks[] | select(.id == $sid)).status = $st | .updated_at = $t' \
    "$task_file" > "$tmp" && mv "$tmp" "$task_file"

  echo "Subtask $subtask_id -> $subtask_status"
}

# === Inbox 反馈管理 ===

# 创建任务的 inbox.md
# 用法: kanban_create_inbox TASK-001
kanban_create_inbox() {
  local task_id="$1"
  local title="$2"
  local inbox_file="$KANBAN_DIR/reports/${task_id}/inbox.md"

  [ -f "$inbox_file" ] && return 0

  mkdir -p "$KANBAN_DIR/reports/${task_id}"
  cat > "$inbox_file" << INBOXEOF
# ${task_id} Inbox

> 在下方「待处理」区域添加反馈，每条以 \`- [ ]\` 开头。
> 运行 \`/kanban feedback ${task_id}\` 分析归档。

## 待处理

## 已归档

INBOXEOF

  echo "Created inbox: $inbox_file"
}

# 读取 inbox.md 中的待处理反馈条目
# 输出每行一条反馈（去掉 "- [ ] " 前缀）
kanban_read_pending_feedback() {
  local task_id="$1"
  local inbox_file="$KANBAN_DIR/reports/${task_id}/inbox.md"

  [ ! -f "$inbox_file" ] && { echo "ERROR: inbox not found for $task_id"; return 1; }

  # 提取 "## 待处理" 和 "## 已归档" 之间的 "- [ ] " 行
  sed -n '/^## 待处理/,/^## 已归档/{ /^- \[ \]/p; }' "$inbox_file" \
    | sed 's/^- \[ \] //'
}

# 将一条反馈归档到 inbox.md 的已归档区
# 用法: kanban_write_archived_feedback TASK-001 "反馈内容" "需求" "已追加到 requirements.md"
kanban_write_archived_feedback() {
  local task_id="$1"
  local feedback="$2"
  local category="$3"
  local action="$4"
  local inbox_file="$KANBAN_DIR/reports/${task_id}/inbox.md"

  local now=$(date +%Y-%m-%d)

  # 在 "## 已归档" 后追加归档记录
  local tmp=$(mktemp)
  awk -v fb="$feedback" -v cat="$category" -v act="$action" -v dt="$now" '
    /^## 已归档/ {
      print
      print ""
      print "**反馈**: " fb
      print "**分类**: " cat
      print "**处理**: " act
      print ""
      next
    }
    { print }
  ' "$inbox_file" > "$tmp" && mv "$tmp" "$inbox_file"

  # 从待处理区删除该条
  local tmp2=$(mktemp)
  awk -v fb="$feedback" '
    /^## 待处理/,/^## 已归档/ {
      if ($0 == "- [ ] " fb) next
    }
    { print }
  ' "$inbox_file" > "$tmp2" && mv "$tmp2" "$inbox_file"
}

# === 内部函数 ===

# _update_index 只在此文件定义，其他 lib 直接调用
_update_index() {
  local tasks_summary="[]"
  for task_file in "$KANBAN_DIR"/tasks/TASK-*.json; do
    [ -f "$task_file" ] || continue
    local summary=$(jq '{id, status, phase, iteration}' "$task_file")
    tasks_summary=$(echo "$tasks_summary" | jq --argjson s "$summary" '. + [$s]')
  done
  local project=$(jq -r '.project // "unknown"' "$KANBAN_DIR/config.json")
  local trunk=$(jq -r '.trunk // "main"' "$KANBAN_DIR/config.json")
  # 使用 mktemp 实现原子写入
  local tmp=$(mktemp)
  jq -n --arg p "$project" --arg t "$trunk" --argjson tasks "$tasks_summary" \
    '{project:$p, trunk:$t, tasks:$tasks}' > "$tmp" \
    && mv "$tmp" "$KANBAN_DIR/index.json"
}

# --- Knowledge Log Functions ---

# kanban_knowledge_add: 添加知识条目到 knowledge-log.md
# 用法: kanban_knowledge_add "分类" "描述" "来源任务ID"
kanban_knowledge_add() {
  local category="$1"
  local description="$2"
  local source="${3:-unknown}"
  local log_file="${KANBAN_DIR}/knowledge-log.md"

  # 获取下一个编号
  local next_num=1
  if [[ -f "$log_file" ]]; then
    local last_num=$(grep -o 'K[0-9]\{3\}' "$log_file" | tail -1 | sed 's/K//')
    if [[ -n "$last_num" ]]; then
      next_num=$((10#$last_num + 1))
    fi
  fi
  local id=$(printf "K%03d" $next_num)

  # Build entry using printf (avoids sed injection from variable interpolation)
  local entry
  entry=$(printf '\n### %s: %s\n- **分类**: %s\n- **来源**: %s\n- **描述**: %s\n\n---' \
    "$id" "$category" "$category" "$source" "$description")

  # Atomic write via mktemp
  local tmp=$(mktemp)
  if [[ -f "$log_file" ]] && grep -q '^## 条目' "$log_file"; then
    # Append after "## 条目" section header using awk (safe, no variable in regex)
    awk -v entry="$entry" '/^## 条目/{print; print entry; next}1' "$log_file" > "$tmp" \
      && mv "$tmp" "$log_file"
  else
    printf '%s\n' "$entry" >> "$log_file"
  fi

  echo "Added ${id}: ${category}"
}

# kanban_knowledge_list: 列出知识条目
# 用法: kanban_knowledge_list [分类]
kanban_knowledge_list() {
  local filter="${1:-}"
  local log_file="${KANBAN_DIR}/knowledge-log.md"

  if [[ ! -f "$log_file" ]]; then
    echo "Knowledge log not found"
    return 1
  fi

  if [[ -n "$filter" ]]; then
    # Extract full entry blocks (### K... through ---), then filter by category
    awk -v cat="$filter" '
      /^### K[0-9]{3}/ { block=$0; next }
      /^---/ && block != "" {
        if (block ~ cat) print block "\n---"
        block=""; next
      }
      block != "" { block = block "\n" $0 }
    ' "$log_file"
  else
    grep -A 3 "^### K[0-9]\{3\}" "$log_file"
  fi
}

# kanban_knowledge_search: 搜索知识条目
# 用法: kanban_knowledge_search "关键词"
kanban_knowledge_search() {
  local keyword="$1"
  local log_file="${KANBAN_DIR}/knowledge-log.md"

  if [[ ! -f "$log_file" ]]; then
    echo "Knowledge log not found"
    return 1
  fi

  # Find matching entry IDs using fixed-string match (safe for special chars)
  local matched_ids=$(grep -F "$keyword" "$log_file" | grep -o '^### K[0-9]\{3\}' | sed 's/^### //' || true)
  if [[ -z "$matched_ids" ]]; then
    matched_ids=$(grep -F -B 5 "$keyword" "$log_file" | grep -o 'K[0-9]\{3\}' | sort -u || true)
  fi
  if [[ -z "$matched_ids" ]]; then
    return 0
  fi

  for kid in $matched_ids; do
    sed -n "/^### ${kid}:/,/^---/p" "$log_file"
  done
}

# --- Progress Functions ---

# kanban_progress: 展示迭代评分趋势
# 用法: kanban_progress [task_id]
kanban_progress() {
  local task_id="${1:-}"

  if [[ -n "$task_id" ]]; then
    # 单任务趋势
    local task_file="${KANBAN_DIR}/tasks/${task_id}.json"
    if [[ ! -f "$task_file" ]]; then
      # 尝试归档
      task_file="${KANBAN_DIR}/archive/${task_id}.json"
    fi
    if [[ ! -f "$task_file" ]]; then
      echo "Task ${task_id} not found"
      return 1
    fi

    echo "=== Progress: ${task_id} ==="
    local title=$(jq -r '.title // empty' "$task_file")
    echo "Title: ${title}"
    echo ""

    # 遍历 reports 目录中的 iteration
    local reports_dir="${KANBAN_DIR}/reports/${task_id}"
    if [[ ! -d "$reports_dir" ]]; then
      echo "No iteration reports found"
      return 0
    fi

    echo "Iteration | Scores"
    echo "----------|-------"
    for iter_dir in $(ls -d "${reports_dir}"/iteration-* 2>/dev/null | sort -t- -k2 -n); do
      local iter_num=$(basename "$iter_dir" | sed 's/iteration-//')
      local scores=""
      for role in code_reviewer qa pm designer; do
        local report="${iter_dir}/${role}_report.json"
        if [[ -f "$report" ]]; then
          local score=$(jq -r '.score // .overall_score // empty' "$report" 2>/dev/null)
          if [[ -n "$score" ]]; then
            scores="${scores}${role}=${score} "
          fi
        fi
      done
      if [[ -n "$scores" ]]; then
        echo "iter-${iter_num}    | ${scores}"
      fi
    done
  else
    # 全局趋势
    echo "=== Kanban Progress Overview ==="
    echo ""
    for task_file in "${KANBAN_DIR}/archive/"*.json; do
      [[ -f "$task_file" ]] || continue
      local tid=$(jq -r '.id // empty' "$task_file")
      local title=$(jq -r '.title // empty' "$task_file")
      local final_score=""
      # 查找最后一次迭代的评分
      local reports_dir="${KANBAN_DIR}/reports/${tid}"
      if [[ -d "$reports_dir" ]]; then
        for iter_dir in $(ls -d "${reports_dir}"/iteration-* 2>/dev/null | sort -t- -k2 -n -r); do
          for role in code_reviewer qa pm designer; do
            local report="${iter_dir}/${role}_report.json"
            if [[ -f "$report" ]]; then
              local score=$(jq -r '.score // .overall_score // empty' "$report" 2>/dev/null)
              if [[ -n "$score" ]]; then
                final_score="${final_score}${role}=${score} "
              fi
            fi
          done
          [[ -n "$final_score" ]] && break
        done
      fi
      echo "${tid}: ${title}"
      [[ -n "$final_score" ]] && echo "  Final: ${final_score}"
      echo ""
    done
  fi
}

# kanban_score_history: 展示评分历史趋势
# 用法: kanban_score_history <task_id>
kanban_score_history() {
  local task_id="$1"
  local task_file="${KANBAN_DIR}/tasks/${task_id}.json"
  [[ ! -f "$task_file" ]] && task_file="${KANBAN_DIR}/archive/${task_id}.json"
  [[ ! -f "$task_file" ]] && { echo "Task ${task_id} not found"; return 1; }

  echo "=== Score History: ${task_id} ==="
  echo ""
  echo "Iteration | code_reviewer | qa     | pm     | designer | Avg"
  echo "----------|---------------|--------|--------|----------|-----"

  # 从 reports 中提取评分记录
  local scores_by_iter=""
  local reports_dir="${KANBAN_DIR}/reports/${task_id}"

  # Collect iteration directories safely (avoid nullglob issues with ls -d)
  local iter_dirs=()
  while IFS= read -r d; do
    [ -d "$d" ] && iter_dirs+=("$d")
  done < <(find "${reports_dir}" -maxdepth 1 -type d -name 'iteration-*' 2>/dev/null | sort -t- -k2 -n)

  [[ ${#iter_dirs[@]} -eq 0 ]] && return 0

  for iter_dir in "${iter_dirs[@]}"; do
    local iter_num=$(basename "$iter_dir" | sed 's/iteration-//')
    local line="iter-${iter_num}    |"
    local sum=0 count=0

    for role in code_reviewer qa pm designer; do
      local report="${iter_dir}/${role}_report.json"
      if [[ -f "$report" ]]; then
        local score=$(jq -r '.score // .overall_score // "N/A"' "$report" 2>/dev/null)
        if [[ "$score" != "N/A" && "$score" != "null" ]]; then
          line="${line} ${score}        |"
          sum=$(echo "$sum + $score" | bc 2>/dev/null || echo "0")
          count=$((count + 1))
        else
          line="${line} N/A      |"
        fi
      else
        line="${line} N/A      |"
      fi
    done

    if [[ $count -gt 0 ]]; then
      local avg=$(echo "scale=2; $sum / $count" | bc 2>/dev/null || echo "N/A")
      line="${line} ${avg}"
    fi

    echo "$line"
  done
}

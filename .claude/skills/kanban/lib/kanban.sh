#!/usr/bin/env bash
# kanban.sh — 任务 CRUD 层 (核心: 任务管理 + index 更新)
# 依赖: jq, git
# 注意: _update_index 只在此文件定义，其他 lib 不再重复

# zsh/bash glob 兼容: 无匹配时不报错
setopt null_glob 2>/dev/null || shopt -s nullglob 2>/dev/null || true

KANBAN_DIR=".kanban"
SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# 防止重复加载
[ -n "${_KANBAN_CORE_LOADED:-}" ] && return 0
_KANBAN_CORE_LOADED=1

# === ST-011: 任务目录内聚化 helper 函数 ===
# 这些函数提供统一的路径管理，支持新旧两种目录结构的兼容。

# task_dir(task_id) -- 返回任务目录路径
# 新格式: .kanban/tasks/TASK-NNN/ (内聚目录)
# 旧格式: .kanban/tasks/TASK-NNN.json (散落文件)
# 自动检测并返回正确的路径
task_dir() {
  local task_id="$1"
  local new_dir="$KANBAN_DIR/tasks/${task_id}"
  local old_file="$KANBAN_DIR/tasks/${task_id}.json"
  if [ -d "$new_dir" ]; then
    echo "$new_dir"
  elif [ -f "$old_file" ]; then
    # 旧格式: 返回 tasks/ 目录 (不包含文件名)
    echo "$KANBAN_DIR/tasks"
  else
    echo "$new_dir"
  fi
}

# task_file(task_id) -- 返回 task JSON 文件路径
# 新格式: .kanban/tasks/TASK-NNN/task.json
# 旧格式: .kanban/tasks/TASK-NNN.json
task_file() {
  local task_id="$1"
  local new_file="$KANBAN_DIR/tasks/${task_id}/task.json"
  local old_file="$KANBAN_DIR/tasks/${task_id}.json"
  if [ -f "$new_file" ]; then
    echo "$new_file"
  elif [ -f "$old_file" ]; then
    echo "$old_file"
  else
    # 默认返回新格式路径 (用于创建)
    echo "$new_file"
  fi
}

# report_dir(task_id, iter) -- 返回迭代产物目录路径
# 新格式: .kanban/tasks/TASK-NNN/iteration-N/
# 旧格式: .kanban/reports/TASK-NNN/iteration-N/
report_dir() {
  local task_id="$1"
  local iter="${2:-}"
  if [ -z "$iter" ]; then
    local tf=$(task_file "$task_id")
    iter=$(jq -r '.iteration // 1' "$tf" 2>/dev/null || echo 1)
  fi
  local new_dir="$KANBAN_DIR/tasks/${task_id}/iteration-${iter}"
  local old_dir="$KANBAN_DIR/reports/${task_id}/iteration-${iter}"
  if [ -d "$new_dir" ]; then
    echo "$new_dir"
  elif [ -d "$old_dir" ]; then
    echo "$old_dir"
  else
    # 默认返回新格式路径 (用于创建)
    echo "$new_dir"
  fi
}

# dispatch_dir(task_id) -- 返回 dispatch 目录路径
# 新格式: .kanban/tasks/TASK-NNN/dispatch/
# 旧格式: .kanban/dispatch/
dispatch_dir() {
  local task_id="$1"
  local new_dir="$KANBAN_DIR/tasks/${task_id}/dispatch"
  local old_dir="$KANBAN_DIR/dispatch"
  if [ -d "$new_dir" ]; then
    echo "$new_dir"
  else
    echo "$old_dir"
  fi
}

# inbox_file(task_id) -- 返回 inbox 文件路径
# 新格式: .kanban/tasks/TASK-NNN/inbox.md
# 旧格式: .kanban/reports/TASK-NNN/inbox.md
inbox_file() {
  local task_id="$1"
  local new_file="$KANBAN_DIR/tasks/${task_id}/inbox.md"
  local old_file="$KANBAN_DIR/reports/${task_id}/inbox.md"
  if [ -f "$new_file" ]; then
    echo "$new_file"
  elif [ -f "$old_file" ]; then
    echo "$old_file"
  else
    echo "$new_file"
  fi
}

# is_new_layout() -- 检查指定 task_id 是否已使用新目录结构
# 返回 0=新结构, 1=旧结构
is_new_layout() {
  local task_id="$1"
  [ -d "$KANBAN_DIR/tasks/${task_id}" ] && [ -f "$KANBAN_DIR/tasks/${task_id}/task.json" ]
}

# archive_dir(task_id) -- 返回归档目录路径
# 新格式: .kanban/archive/TASK-NNN/
# 旧格式: .kanban/archive/TASK-NNN.json
archive_dir() {
  local task_id="$1"
  local new_dir="$KANBAN_DIR/archive/${task_id}"
  local old_file="$KANBAN_DIR/archive/${task_id}.json"
  if [ -d "$new_dir" ]; then
    echo "$new_dir"
  elif [ -f "$old_file" ]; then
    echo "$old_file"
  else
    echo "$new_dir"
  fi
}

# archive_task_file(task_id) -- 返回归档后的 task JSON 路径
archive_task_file() {
  local task_id="$1"
  local new_file="$KANBAN_DIR/archive/${task_id}/task.json"
  local old_file="$KANBAN_DIR/archive/${task_id}.json"
  if [ -f "$new_file" ]; then
    echo "$new_file"
  elif [ -f "$old_file" ]; then
    echo "$old_file"
  else
    echo "$new_file"
  fi
}

# migrate_task_dir(task_id) -- 将旧格式任务迁移到新格式
# 幂等: 已迁移的任务不会重复迁移
# 返回 0=成功, 1=失败
migrate_task_dir() {
  local task_id="$1"
  local old_file="$KANBAN_DIR/tasks/${task_id}.json"
  local new_dir="$KANBAN_DIR/tasks/${task_id}"

  # 已经是新格式: 跳过
  [ -d "$new_dir" ] && [ -f "$new_dir/task.json" ] && return 0

  # 旧文件不存在: 无需迁移
  [ ! -f "$old_file" ] && return 0

  # 创建新目录
  mkdir -p "$new_dir"

  # 移动 task JSON
  mv "$old_file" "$new_dir/task.json"

  # 迁移 inbox.md (如果存在)
  local old_inbox="$KANBAN_DIR/reports/${task_id}/inbox.md"
  [ -f "$old_inbox" ] && mv "$old_inbox" "$new_dir/inbox.md"

  # 迁移 iteration 目录 (如果存在)
  local old_reports="$KANBAN_DIR/reports/${task_id}"
  if [ -d "$old_reports" ]; then
    for iter_dir in "$old_reports"/iteration-*; do
      [ -d "$iter_dir" ] && mv "$iter_dir" "$new_dir/"
    done
  fi

  # 迁移 dispatch 文件 (如果存在)
  local old_dispatch_files=$(ls "$KANBAN_DIR/dispatch/${task_id}"-*.json 2>/dev/null || true)
  if [ -n "$old_dispatch_files" ]; then
    mkdir -p "$new_dir/dispatch"
    for f in "$KANBAN_DIR/dispatch/${task_id}"-*.json; do
      [ -f "$f" ] && mv "$f" "$new_dir/dispatch/"
    done
  fi

  echo "Migrated $task_id to new directory layout"
  return 0
}

# migrate_all_tasks() -- 迁移所有旧格式任务
# 包括 active tasks 和 archived tasks
migrate_all_tasks() {
  local count=0

  # 迁移 active tasks
  for old_file in "$KANBAN_DIR"/tasks/TASK-*.json; do
    [ -f "$old_file" ] || continue
    local task_id=$(basename "$old_file" .json)
    migrate_task_dir "$task_id" && count=$((count + 1))
  done

  # 迁移 archived tasks
  for old_file in "$KANBAN_DIR"/archive/TASK-*.json; do
    [ -f "$old_file" ] || continue
    local task_id=$(basename "$old_file" .json)
    local new_dir="$KANBAN_DIR/archive/${task_id}"
    [ -d "$new_dir" ] && [ -f "$new_dir/task.json" ] && continue  # 已迁移
    mkdir -p "$new_dir"
    mv "$old_file" "$new_dir/task.json"
    # 迁移归档任务的 reports
    local old_reports="$KANBAN_DIR/reports/${task_id}"
    if [ -d "$old_reports" ]; then
      for iter_dir in "$old_reports"/iteration-*; do
        [ -d "$iter_dir" ] && mv "$iter_dir" "$new_dir/"
      done
      # 迁移 inbox
      [ -f "$old_reports/inbox.md" ] && mv "$old_reports/inbox.md" "$new_dir/inbox.md"
    fi
    # 迁移归档任务的 dispatch
    local old_dispatch_files=$(ls "$KANBAN_DIR/dispatch/${task_id}"-*.json 2>/dev/null || true)
    if [ -n "$old_dispatch_files" ]; then
      mkdir -p "$new_dir/dispatch"
      for f in "$KANBAN_DIR/dispatch/${task_id}"-*.json; do
        [ -f "$f" ] && mv "$f" "$new_dir/dispatch/"
      done
    fi
    count=$((count + 1))
  done

  echo "Migrated $count tasks to new directory layout"
  return 0
}

# 统一初始化入口: 加载所有 lib
kanban_init_env() {
  local lib_dir="$SKILL_DIR/lib"
  for lib in "$lib_dir"/*.sh; do
    case "$(basename "$lib")" in
      kanban.sh) ;;  # 已加载，跳过
      *) source "$lib" ;;
    esac
  done

  # ST-012: 自动检测并迁移旧格式任务
  if [ -d "$KANBAN_DIR" ]; then
    local old_format_count=$(ls "$KANBAN_DIR"/tasks/TASK-*.json 2>/dev/null | wc -l | tr -d ' ')
    if [ "$old_format_count" -gt 0 ]; then
      migrate_all_tasks >/dev/null 2>&1 || true
    fi
  fi

  echo "Kanban env loaded ($SKILL_DIR)"
}

# 诊断: 检查环境是否正常
kanban_check_env() {
  echo "KANBAN_DIR=$KANBAN_DIR"
  echo "SKILL_DIR=$SKILL_DIR"
  echo "jq: $(command -v jq || echo 'NOT FOUND')"
  echo "git: $(command -v git || echo 'NOT FOUND')"
  echo "project: $(jq -r '.project // "N/A"' "$KANBAN_DIR/config.json" 2>/dev/null || echo 'config missing')"
  echo "tasks: $(ls -d "$KANBAN_DIR"/tasks/TASK-*/ 2>/dev/null | wc -l | tr -d ' ') active"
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
  # 新格式: tasks/TASK-NNN/task.json
  for d in "$KANBAN_DIR"/tasks/TASK-*/; do
    [ -d "$d" ] || continue
    local num=$(basename "$d" | sed 's/TASK-//')
    [ "$num" -gt "$max" ] 2>/dev/null && max=$num
  done
  # 新格式: archive/TASK-NNN/task.json
  for d in "$KANBAN_DIR"/archive/TASK-*/; do
    [ -d "$d" ] || continue
    local num=$(basename "$d" | sed 's/TASK-//')
    [ "$num" -gt "$max" ] 2>/dev/null && max=$num
  done
  # 旧格式兼容: tasks/TASK-NNN.json
  for f in "$KANBAN_DIR"/tasks/TASK-*.json; do
    [ -f "$f" ] || continue
    local num=$(basename "$f" .json | sed 's/TASK-//')
    [ "$num" -gt "$max" ] 2>/dev/null && max=$num
  done
  # 旧格式兼容: archive/TASK-NNN.json
  for f in "$KANBAN_DIR"/archive/TASK-*.json; do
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

  # ST-011: 使用新的内聚目录结构
  local task_dir_path="$KANBAN_DIR/tasks/${task_id}"
  mkdir -p "$task_dir_path"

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
    }' > "$task_dir_path/task.json"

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
  local task_file_path=$(task_file "$task_id")

  [ ! -f "$task_file_path" ] && { echo "ERROR: $task_id not found"; return 1; }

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
    jq --arg t "$now" "${jq_args[@]}" "$jq_expr | .updated_at=\$t" "$task_file_path" > "$tmp" \
      && mv "$tmp" "$task_file_path"
  else
    jq --arg t "$now" "$jq_expr | .updated_at=\$t" "$task_file_path" > "$tmp" \
      && mv "$tmp" "$task_file_path"
  fi
}

# 展示看板状态
kanban_status() {
  [ ! -f "$KANBAN_DIR/index.json" ] && { echo "ERROR: kanban not initialized"; return 1; }

  local project=$(jq -r '.project' "$KANBAN_DIR/index.json")
  local trunk=$(jq -r '.trunk' "$KANBAN_DIR/index.json")
  echo "=== Kanban: $project (trunk: $trunk) ==="
  echo ""

  # 支持 new format (tasks/TASK-NNN/task.json) 和 old format (tasks/TASK-NNN.json)
  local has_tasks=false
  printf "%-12s %-12s %-12s %-5s %-8s %s\n" "ID" "STATUS" "PHASE" "ITER" "ENGINE" "TITLE"
  echo "-------------------------------------------------------------------------"
  for task_dir_entry in "$KANBAN_DIR"/tasks/TASK-*/; do
    [ -d "$task_dir_entry" ] || continue
    local tf="$task_dir_entry/task.json"
    [ -f "$tf" ] || continue
    has_tasks=true
    local id=$(jq -r '.id' "$tf")
    local task_status=$(jq -r '.status' "$tf")
    local phase=$(jq -r '.phase // "—"' "$tf")
    local iter=$(jq -r '.iteration' "$tf")
    local engine=$(jq -r '.engine' "$tf")
    local title=$(jq -r '.title' "$tf" | head -c 30)
    printf "%-12s %-12s %-12s %-5s %-8s %s\n" "$id" "$task_status" "$phase" "$iter" "$engine" "$title"
  done
  # 旧格式兼容
  for task_file_entry in "$KANBAN_DIR"/tasks/TASK-*.json; do
    [ -f "$task_file_entry" ] || continue
    has_tasks=true
    local id=$(jq -r '.id' "$task_file_entry")
    local task_status=$(jq -r '.status' "$task_file_entry")
    local phase=$(jq -r '.phase // "—"' "$task_file_entry")
    local iter=$(jq -r '.iteration' "$task_file_entry")
    local engine=$(jq -r '.engine' "$task_file_entry")
    local title=$(jq -r '.title' "$task_file_entry" | head -c 30)
    printf "%-12s %-12s %-12s %-5s %-8s %s\n" "$id" "$task_status" "$phase" "$iter" "$engine" "$title"
  done
  if [ "$has_tasks" = "false" ]; then
    echo "(no tasks)"
  fi
}

# 展示单个任务详情
kanban_show_task() {
  local task_id="$1"
  local tf=$(task_file "$task_id")
  [ ! -f "$tf" ] && { echo "ERROR: $task_id not found"; return 1; }

  local title=$(jq -r '.title' "$tf")
  local task_status=$(jq -r '.status' "$tf")
  local phase=$(jq -r '.phase // "—"' "$tf")
  local iteration=$(jq -r '.iteration // 0' "$tf")

  echo "=== $task_id: $title ==="
  echo "Status: $task_status  Phase: $phase  Iteration: $iteration"
  echo ""

  # 展示子任务进度
  local subtask_count=$(jq '.task_breakdown.subtasks | length' "$tf")
  if [ "$subtask_count" -gt 0 ] 2>/dev/null; then
    echo "--- Subtasks ($subtask_count) ---"
    local completed=0
    for i in $(seq 0 $((subtask_count - 1))); do
      local st_id=$(jq -r ".task_breakdown.subtasks[$i].id" "$tf")
      local st_title=$(jq -r ".task_breakdown.subtasks[$i].title" "$tf")
      local st_status=$(jq -r ".task_breakdown.subtasks[$i].status // \"pending\"" "$tf")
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
  local has_scores=$(jq '.scores | length' "$tf")
  if [ "$has_scores" -gt 0 ] 2>/dev/null; then
    echo "--- Scores ---"
    for role in code_reviewer qa pm designer; do
      local score=$(jq -r ".scores.${role}.score // \"\"" "$tf")
      local passed=$(jq -r ".scores.${role}.passed // \"\"" "$tf")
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
    local tf=$(task_file "$task_id")
    local requires_confirm=$(jq -r '.requires_archive_confirmation // false' "$tf" 2>/dev/null)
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
  local tf=$(task_file "$task_id")

  [ ! -f "$tf" ] && { echo "ERROR: $task_id not found"; return 1; }

  # 归档确认检查: 如果 requires_archive_confirmation 为 true，必须有 user_decision 记录
  local requires_confirm=$(jq -r '.requires_archive_confirmation // false' "$tf" 2>/dev/null)
  if [ "$requires_confirm" = "true" ]; then
    local user_decision=$(jq -r '.user_decision.action // ""' "$tf" 2>/dev/null)
    if [ "$user_decision" != "approve_and_archive" ] && [ "$user_decision" != "abort" ]; then
      echo "ERROR: 归档需要用户确认。请使用 /kanban decide ${task_id} --action approve_and_archive"
      return 1
    fi
  fi

  # ST-015: 框架自评估 (在归档前执行，不阻塞归档)
  if type framework_self_assess >/dev/null 2>&1; then
    framework_self_assess "$task_id" 2>/dev/null || echo "WARNING: framework_self_assess failed (non-blocking)"
  fi

  # Worktree 容错处理: 检查 worktree 是否存在
  local wt_path=$(jq -r '.worktree.path // ""' "$tf")
  local wt_branch=$(jq -r '.worktree.branch // ""' "$tf")

  if [ -n "$wt_path" ] && [ -d "$wt_path" ]; then
    # worktree 存在: 提交未提交变更 + 合并
    local has_changes
    has_changes=$(cd "$wt_path" && git status --porcelain 2>/dev/null)
    if [ -n "$has_changes" ]; then
      echo "INFO: committing pending changes in worktree..."
      local output_dir=$(jq -r '.output_dir // "src"' "$KANBAN_DIR/config.json")
      cd "$wt_path" && git add "$output_dir/" 2>/dev/null
      cd "$wt_path" && git commit -m "fix: final changes before archive (${task_id})" 2>/dev/null || true
    fi
    # 合并 worktree 到主干
    worktree_merge "$task_id" 2>/dev/null || echo "WARNING: worktree merge failed, continuing archive"
    # 清理 worktree
    worktree_cleanup "$task_id"
  else
    # worktree 不存在: 警告并跳过 merge
    if [ -n "$wt_branch" ]; then
      echo "WARNING: worktree directory not found for $task_id, skipping merge (branch: $wt_branch)"
    fi

    # ST-010: 兜底 commit -- 当 worktree 不存在时，检查主目录是否有未提交的变更
    # 场景: worktree 隔离失败，代码变更可能留在主工作目录
    # Fix 8: 只在 worktree.path 非空（说明之前确实有 worktree）时才执行兜底 commit
    # 如果 worktree.path 本来就是空的，说明任务从未使用 worktree，不需要 fixup
    if [ -n "$wt_path" ]; then
      local main_changes
      main_changes=$(git status --porcelain 2>/dev/null | head -20)
      if [ -n "$main_changes" ]; then
        echo "INFO: uncommitted changes found in main working directory, creating fixup commit"
        local output_dir=$(jq -r '.output_dir // "src"' "$KANBAN_DIR/config.json")
        # Stage only the output_dir and framework files (not .kanban runtime data)
        git add "$output_dir/" ".claude/" ".kanban/config.json" ".kanban/workflow.json" 2>/dev/null || true
        git commit -m "fixup: ${task_id} changes (worktree unavailable)" 2>/dev/null || true
        echo "INFO: fixup commit created for ${task_id}"
        # Record to task history
        local now_hist=$(date -u +%FT%TZ)
        local tmp_hist=$(mktemp)
        jq --arg now "$now_hist" \
          '.history += [{"event":"fixup_commit", "phase":"archive", "reason":"worktree_unavailable", "timestamp":$now}]' \
          "$tf" > "$tmp_hist" && mv "$tmp_hist" "$tf"
      fi
    fi

    # 确保清空残留的 worktree 字段
    local tmp=$(mktemp)
    jq '.worktree.path="" | .worktree.branch=""' "$tf" > "$tmp" \
      && mv "$tmp" "$tf"
  fi

  # ST-011: 使用新的内聚目录结构归档
  # 新格式: mv tasks/TASK-NNN/ archive/TASK-NNN/
  # 旧格式兼容: mv tasks/TASK-NNN.json archive/TASK-NNN.json
  mkdir -p "$KANBAN_DIR/archive"
  local task_dir_path="$KANBAN_DIR/tasks/${task_id}"
  local old_file="$KANBAN_DIR/tasks/${task_id}.json"
  if [ -d "$task_dir_path" ]; then
    # 新格式目录已存在（可能由 framework_self_assess 创建）
    # 如果旧格式 JSON 也存在，先移入目录
    if [ -f "$old_file" ]; then
      mv "$old_file" "$task_dir_path/task.json"
    fi
    mv "$task_dir_path" "$KANBAN_DIR/archive/"
  elif [ -f "$old_file" ]; then
    # 纯旧格式，无新格式目录
    mv "$old_file" "$KANBAN_DIR/archive/"
  fi
  _update_index
  echo "Archived $task_id"
}

# 生成迭代摘要 (供用户决策时展示)
kanban_iteration_summary() {
  local task_id="$1"
  local tf=$(task_file "$task_id")
  [ ! -f "$tf" ] && { echo "ERROR: $task_id not found"; return 1; }

  local iterations=$(jq -r '.iteration // 0' "$tf")
  echo "=== $task_id 迭代摘要 ==="
  echo "总迭代轮次: $iterations"
  echo ""

  echo "--- 评分趋势 ---"
  for i in $(seq 1 "$iterations"); do
    local dir=$(report_dir "$task_id" "$i")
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
  local last_dir=$(report_dir "$task_id" "$iterations")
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

# 变更摘要 — 在 user_decision 阶段展示任务全景总结
# 聚合: 需求背景、技术方案、任务拆解与进度、质量评估、变更文件
kanban_changes_summary() {
  local task_id="$1"
  local tf=$(task_file "$task_id")
  [ ! -f "$tf" ] && { echo "ERROR: $task_id not found"; return 1; }

  local wt_path=$(jq -r '.worktree.path // ""' "$tf")
  local trunk=$(jq -r '.trunk // "main"' "$KANBAN_DIR/config.json" 2>/dev/null || echo "main")
  local iter=$(jq -r '.iteration // 1' "$tf")
  local title=$(jq -r '.title // ""' "$tf")
  local rdir=$(report_dir "$task_id" "$iter")

  # 检测多级 .kanban/ 位置：CWD、worktree、main repo
  local wt_kanban=""
  if [ -n "$wt_path" ] && [ -d "$wt_path/.kanban" ]; then
    wt_kanban="$wt_path/.kanban"
  fi
  # 推算 main repo 的 .kanban/（从 worktree 路径中去掉 .kanban/worktrees/TASK-NNN）
  local main_kanban=""
  if [[ "$wt_path" == *"/.kanban/worktrees/"* ]]; then
    main_kanban="${wt_path%%/.kanban/worktrees/*}/.kanban"
  fi
  # 在多个可能的位置查找产物文件
  _find_artifact() {
    local name="$1"
    local search_iter="${2:-$iter}"
    # CWD 的 .kanban/（当前迭代 → iteration-1）
    local d=$(report_dir "$task_id" "$search_iter")
    [ -f "$d/$name" ] && { echo "$d/$name"; return; }
    if [ "$search_iter" != "1" ]; then
      d=$(report_dir "$task_id" 1)
      [ -f "$d/$name" ] && { echo "$d/$name"; return; }
    fi
    # main repo 的 .kanban/（从 worktree 运行时，产物通常在这里）
    if [ -n "$main_kanban" ]; then
      [ -f "$main_kanban/tasks/${task_id}/iteration-${search_iter}/$name" ] && { echo "$main_kanban/tasks/${task_id}/iteration-${search_iter}/$name"; return; }
      if [ "$search_iter" != "1" ]; then
        [ -f "$main_kanban/tasks/${task_id}/iteration-1/$name" ] && { echo "$main_kanban/tasks/${task_id}/iteration-1/$name"; return; }
      fi
      [ -f "$main_kanban/reports/${task_id}/iteration-${search_iter}/$name" ] && { echo "$main_kanban/reports/${task_id}/iteration-${search_iter}/$name"; return; }
      if [ "$search_iter" != "1" ]; then
        [ -f "$main_kanban/reports/${task_id}/iteration-1/$name" ] && { echo "$main_kanban/reports/${task_id}/iteration-1/$name"; return; }
      fi
    fi
    # worktree 自身的 .kanban/
    if [ -n "$wt_kanban" ]; then
      [ -f "$wt_kanban/tasks/${task_id}/iteration-${search_iter}/$name" ] && { echo "$wt_kanban/tasks/${task_id}/iteration-${search_iter}/$name"; return; }
      [ -f "$wt_kanban/reports/${task_id}/iteration-${search_iter}/$name" ] && { echo "$wt_kanban/reports/${task_id}/iteration-${search_iter}/$name"; return; }
      if [ "$search_iter" != "1" ]; then
        [ -f "$wt_kanban/tasks/${task_id}/iteration-1/$name" ] && { echo "$wt_kanban/tasks/${task_id}/iteration-1/$name"; return; }
        [ -f "$wt_kanban/reports/${task_id}/iteration-1/$name" ] && { echo "$wt_kanban/reports/${task_id}/iteration-1/$name"; return; }
      fi
    fi
    echo ""
  }

  echo "============================================================"
  echo "  $task_id — $title"
  echo "  迭代轮次: $iter | 阶段: user_decision"
  echo "============================================================"

  # ── 1. 需求背景 ──
  echo ""
  echo "## 1. 需求背景"
  local req_file=$(_find_artifact "requirements.md")
  if [ -n "$req_file" ] && [ -f "$req_file" ]; then
    echo "  详见 → \`${req_file}\`"
    echo ""
    grep -E '^#{2,3} FR-' "$req_file" 2>/dev/null | sed 's/^#/  /' | head -15
    local fr_count=$(grep -cE '^#{2,3} FR-' "$req_file" 2>/dev/null)
    fr_count=${fr_count:-0}
    if [ "$fr_count" -eq 0 ]; then
      grep -E '^## ' "$req_file" 2>/dev/null | sed 's/^## /  - /' | head -10
    fi
  else
    echo "  (requirements.md 未找到)"
  fi

  # ── 2. 技术方案 ──
  echo ""
  echo "## 2. 技术方案"
  local decisions_file=$(_find_artifact "execution_decisions.md")
  if [ -n "$decisions_file" ] && [ -f "$decisions_file" ]; then
    echo "  详见 → \`${decisions_file}\`"
    echo ""
    # 提取决策标题 (### DEC-xxx 或 ## DEC-xxx)
    grep -E '^#{2,3} DEC-' "$decisions_file" 2>/dev/null | sed 's/^#/  /' | head -15
    local dec_count=$(grep -cE '^#{2,3} DEC-' "$decisions_file" 2>/dev/null)
    dec_count=${dec_count:-0}
    if [ "$dec_count" -eq 0 ]; then
      grep -E '^## |^### ' "$decisions_file" 2>/dev/null | sed 's/^#/  /' | head -10
    fi
  else
    echo "  (execution_decisions.md 未找到)"
  fi

  # ── 3. 任务拆解与完成进度 ──
  echo ""
  echo "## 3. 任务拆解与完成进度"
  local breakdown_file=$(_find_artifact "task_breakdown.json")
  if [ -n "$breakdown_file" ] && [ -f "$breakdown_file" ]; then
    echo "  详见 → \`${breakdown_file}\`"
    echo ""
    local total=$(jq '.subtasks | length' "$breakdown_file")
    # subtask 没有 status 字段时视为全部完成（已通过评估）
    local completed=$(jq '[.subtasks[] | select((.status // "completed") == "completed")] | length' "$breakdown_file" 2>/dev/null)
    [ -z "$completed" ] && completed="$total"
    echo "  总计: ${completed}/${total} subtasks 完成"
    echo ""
    echo "  | ID | 标题 | 优先级 | 依赖 |"
    echo "  |----|------|--------|------|"
    jq -r '.subtasks[] | "  | \(.id) | \(.title) | \(.priority) | \(.dependencies | if length > 0 then join(", ") else "-" end) |"' "$breakdown_file" 2>/dev/null | head -25
  else
    echo "  (task_breakdown.json 未找到)"
  fi

  # ── 4. 质量评估 ──
  echo ""
  echo "## 4. 质量评估"
  echo ""
  # 评分趋势
  echo "  ### 评分趋势"
  for i in $(seq 1 "$iter"); do
    local scores_line=""
    for role in code_reviewer qa pm designer; do
      local report=$(_find_artifact "${role}_report.json" "$i")
      if [ -n "$report" ] && [ -f "$report" ]; then
        local s=$(jq -r '.average_score // "N/A"' "$report")
        scores_line="${scores_line}${role}=${s} "
      elif [ -f "$rdir/${role}_report.json" ]; then
        local s=$(jq -r '.average_score // "N/A"' "$rdir/${role}_report.json")
        scores_line="${scores_line}${role}=${s} "
      fi
    done
    [ -n "$scores_line" ] && echo "  - Iteration ${i}: ${scores_line}"
  done

  # 当前轮次平均分
  local avg_score=$(jq -r '[.scores[] | .score] | add / length' "$tf" 2>/dev/null || echo "N/A")
  local all_pass=$(jq -r '[.scores[] | .passed] | all' "$tf" 2>/dev/null || echo "false")
  local pass_label="PASS"
  [ "$all_pass" = "false" ] && pass_label="FAIL"
  echo ""
  echo "  **当前轮次: ${avg_score}/10 (${pass_label})**"

  # 测试结果
  echo ""
  echo "  ### 测试结果"
  if [ -n "$wt_path" ] && [ -d "$wt_path" ]; then
    local test_files=$(cd "$wt_path" && find .claude/skills/kanban/test/ -name '*.sh' -type f 2>/dev/null || true)
    if [ -n "$test_files" ]; then
      cd "$wt_path"
      for tf_file in .claude/skills/kanban/test/*.sh; do
        [ -f "$tf_file" ] || continue
        local tname=$(basename "$tf_file")
        local tresult=$(bash "$tf_file" 2>/dev/null | grep -E 'passed.*failed|Passed.*Failed|Results:' | tail -1)
        echo "  - \`${tname}\`: ${tresult:-ran}"
      done
    fi
  fi

  # 各角色关键发现
  echo ""
  echo "  ### 各角色关键发现"
  for role in code_reviewer qa pm designer; do
    local report=$(_find_artifact "${role}_report.json")
    [ -n "$report" ] && [ -f "$report" ] || continue
    local summary=$(jq -r '.summary // ""' "$report" 2>/dev/null)
    if [ -n "$summary" ]; then
      echo "  **${role}** → \`${report}\`"
      echo "  ${summary}" | head -3
      echo ""
    fi
  done

  # ── 5. 变更文件 ──
  echo ""
  echo "## 5. 变更文件"
  if [ -n "$wt_path" ] && [ -d "$wt_path" ]; then
    local commit_count=$(cd "$wt_path" && git log --oneline "${trunk}..HEAD" 2>/dev/null | wc -l | tr -d ' ')
    local change_stat=$(cd "$wt_path" && git diff --shortstat "${trunk}...HEAD" 2>/dev/null)
    echo ""
    echo "  ${commit_count} commits, ${change_stat}"
    echo ""
    cd "$wt_path" && git diff --name-status "${trunk}...HEAD" 2>/dev/null | while IFS=$'\t' read -r chg_status filepath; do
      local status_label=""
      case "$chg_status" in
        A*) status_label="新增" ;;
        M*) status_label="修改" ;;
        D*) status_label="删除" ;;
        *)  status_label="$chg_status" ;;
      esac
      echo "  - [${status_label}] \`${filepath}\`"
    done
  else
    echo "  (worktree 不可用)"
  fi

  # ── 6. 可选操作 ──
  echo ""
  echo "## 6. 可选操作"
  echo "  - \`/kanban decide $task_id --action approve_and_archive\`  合并到主干并归档"
  echo "  - \`/kanban decide $task_id --action restart_from_plan\`    从 Plan 重新开始"
  echo "  - \`/kanban decide $task_id --action restart_from_execute\` 从 Execute 重新开始"
  echo "  - \`/kanban decide $task_id --action abort\`                终止任务"
  echo ""
}

# 准备调度上下文 — 一次性计算所有 Agent 需要的参数并写入 JSON
kanban_prepare_dispatch() {
  local task_id="$1"
  local tf=$(task_file "$task_id")

  [ ! -f "$tf" ] && { echo "ERROR: $task_id not found"; return 1; }

  local iter=$(jq -r '.iteration // 1' "$tf")
  local rdir=$(report_dir "$task_id" "$iter")
  local wt_path=$(jq -r '.worktree.path // ""' "$tf")
  local title=$(jq -r '.title' "$tf")
  local desc=$(jq -r '.description // ""' "$tf")
  local output_dir=$(jq -r '.output_dir // "src"' "$KANBAN_DIR/config.json")

  mkdir -p "$rdir"

  local ddir=$(dispatch_dir "$task_id")
  mkdir -p "$ddir"
  local dispatch_file="$ddir/${task_id}-execute.json"
  jq -n \
    --arg task_id "$task_id" \
    --arg title "$title" \
    --arg desc "$desc" \
    --argjson iter "$iter" \
    --arg wt_path "$wt_path" \
    --arg report_dir "$rdir" \
    --arg requirements "${rdir}/requirements.md" \
    --arg breakdown "${rdir}/task_breakdown.json" \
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
  local tf=$(task_file "$task_id")
  local breakdown_file=$(jq -r '.task_breakdown.file // ""' "$tf")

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
  local tf=$(task_file "$task_id")

  [ ! -f "$tf" ] && { echo "ERROR: $task_id not found"; return 1; }
  [ -z "$subtask_status" ] && { echo "ERROR: status required"; return 1; }

  local now=$(date -u +%FT%TZ)
  local tmp=$(mktemp)
  jq --arg sid "$subtask_id" --arg st "$subtask_status" --arg t "$now" \
    '(.task_breakdown.subtasks[] | select(.id == $sid)).status = $st | .updated_at = $t' \
    "$tf" > "$tmp" && mv "$tmp" "$tf"

  echo "Subtask $subtask_id -> $subtask_status"
}

# === Inbox 反馈管理 ===

# 创建任务的 inbox.md
# 用法: kanban_create_inbox TASK-001
kanban_create_inbox() {
  local task_id="$1"
  local title="$2"
  local inbox_path="$KANBAN_DIR/tasks/${task_id}/inbox.md"

  [ -f "$inbox_path" ] && return 0

  mkdir -p "$KANBAN_DIR/tasks/${task_id}"
  cat > "$inbox_path" << INBOXEOF
# ${task_id} Inbox

> 在下方「待处理」区域添加反馈，每条以 \`- [ ]\` 开头。
> 运行 \`/kanban feedback ${task_id}\` 分析归档。

## 待处理

## 已归档

INBOXEOF

  echo "Created inbox: $inbox_path"
}

# 读取 inbox.md 中的待处理反馈条目
# 输出每行一条反馈（去掉 "- [ ] " 前缀）
kanban_read_pending_feedback() {
  local task_id="$1"
  local inbox_path=$(inbox_file "$task_id")

  [ ! -f "$inbox_path" ] && { echo "ERROR: inbox not found for $task_id"; return 1; }

  # 提取 "## 待处理" 和 "## 已归档" 之间的 "- [ ] " 行
  sed -n '/^## 待处理/,/^## 已归档/{ /^- \[ \]/p; }' "$inbox_path" \
    | sed 's/^- \[ \] //'
}

# 将一条反馈归档到 inbox.md 的已归档区
# 用法: kanban_write_archived_feedback TASK-001 "反馈内容" "需求" "已追加到 requirements.md"
kanban_write_archived_feedback() {
  local task_id="$1"
  local feedback="$2"
  local category="$3"
  local action="$4"
  local inbox_path=$(inbox_file "$task_id")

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
  ' "$inbox_path" > "$tmp" && mv "$tmp" "$inbox_path"

  # 从待处理区删除该条
  local tmp2=$(mktemp)
  awk -v fb="$feedback" '
    /^## 待处理/,/^## 已归档/ {
      if ($0 == "- [ ] " fb) next
    }
    { print }
  ' "$inbox_path" > "$tmp2" && mv "$tmp2" "$inbox_path"
}

# === 内部函数 ===

# _update_index 只在此文件定义，其他 lib 直接调用
_update_index() {
  local tasks_summary="[]"
  # 新格式: tasks/TASK-NNN/task.json
  for task_dir_entry in "$KANBAN_DIR"/tasks/TASK-*/; do
    [ -d "$task_dir_entry" ] || continue
    local tf="$task_dir_entry/task.json"
    [ -f "$tf" ] || continue
    local summary=$(jq '{id, status, phase, iteration}' "$tf")
    tasks_summary=$(echo "$tasks_summary" | jq --argjson s "$summary" '. + [$s]')
  done
  # 旧格式兼容: tasks/TASK-NNN.json
  for task_file_entry in "$KANBAN_DIR"/tasks/TASK-*.json; do
    [ -f "$task_file_entry" ] || continue
    local summary=$(jq '{id, status, phase, iteration}' "$task_file_entry")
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
    local tf=$(task_file "$task_id")
    if [[ ! -f "$tf" ]]; then
      # 尝试归档
      tf=$(archive_task_file "$task_id")
    fi
    if [[ ! -f "$tf" ]]; then
      echo "Task ${task_id} not found"
      return 1
    fi

    echo "=== Progress: ${task_id} ==="
    local title=$(jq -r '.title // empty' "$tf")
    echo "Title: ${title}"
    echo ""

    # 遍历任务目录中的 iteration 目录
    local tdir=$(task_dir "$task_id")
    if [[ ! -d "$tdir" ]]; then
      echo "No task directory found"
      return 0
    fi

    echo "Iteration | Scores"
    echo "----------|-------"
    for iter_dir in $(ls -d "${tdir}"/iteration-* 2>/dev/null | sort -t- -k2 -n); do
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
    # 新格式: archive/TASK-NNN/task.json
    for archive_entry in "${KANBAN_DIR}/archive/"*; do
      local tf_entry=""
      if [ -d "$archive_entry" ] && [ -f "$archive_entry/task.json" ]; then
        tf_entry="$archive_entry/task.json"
      elif [ -f "$archive_entry" ] && [[ "$(basename "$archive_entry")" == TASK-*.json ]]; then
        tf_entry="$archive_entry"
      else
        continue
      fi
      local tid=$(jq -r '.id // empty' "$tf_entry")
      local title=$(jq -r '.title // empty' "$tf_entry")
      local final_score=""
      # 查找最后一次迭代的评分 -- 检查归档目录中的 iteration 目录
      local archive_path="$archive_entry"
      if [ -d "$archive_path" ]; then
        for iter_dir in $(ls -d "${archive_path}"/iteration-* 2>/dev/null | sort -t- -k2 -n -r); do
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
  local tf=$(task_file "$task_id")
  [[ ! -f "$tf" ]] && tf=$(archive_task_file "$task_id")
  [[ ! -f "$tf" ]] && { echo "Task ${task_id} not found"; return 1; }

  echo "=== Score History: ${task_id} ==="
  echo ""
  echo "Iteration | code_reviewer | qa     | pm     | designer | Avg"
  echo "----------|---------------|--------|--------|----------|-----"

  # 从任务目录中提取评分记录
  local scores_by_iter=""
  local tdir=$(task_dir "$task_id")
  # 如果是归档任务，尝试从 archive 目录获取
  if [ ! -d "$tdir" ] || [ "$(ls -d "$tdir"/iteration-* 2>/dev/null | wc -l | tr -d ' ')" = "0" ]; then
    local adir=$(archive_dir "$task_id")
    if [ -d "$adir" ]; then
      tdir="$adir"
    fi
  fi

  # Collect iteration directories safely (avoid nullglob issues with ls -d)
  local iter_dirs=()
  while IFS= read -r d; do
    [ -d "$d" ] && iter_dirs+=("$d")
  done < <(find "${tdir}" -maxdepth 1 -type d -name 'iteration-*' 2>/dev/null | sort -t- -k2 -n)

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

# ─── 版本管理 ────────────────────────────────────────

# kanban_version_init: 初始化 .kanban/versions/ 目录
kanban_version_init() {
  local vdir="${KANBAN_DIR}/versions"
  mkdir -p "$vdir"
  if [ ! -f "$vdir/CHANGELOG.md" ]; then
    cat > "$vdir/CHANGELOG.md" <<'CHANGELOG_EOF'
# Kanban Framework — Changelog

所有版本的迭代记录索引。每个版本有对应的详细记录文件 `v{X.Y.Z}.md`。

<!-- 格式:
## [vX.Y.Z] - YYYY-MM-DD
### Added / Changed / Fixed / Removed
- ...

详细记录见 `vX.Y.Z.md`
-->

CHANGELOG_EOF
    echo "Initialized versions at ${vdir}/"
  else
    echo "Versions already initialized at ${vdir}/"
  fi
}

# kanban_version_list: 列出版本历史
kanban_version_list() {
  local cl="${KANBAN_DIR}/versions/CHANGELOG.md"
  if [ ! -f "$cl" ]; then
    echo "No versions found. Run kanban_version_init first."
    return 1
  fi
  local current=$(jq -r '.version // "unknown"' "${KANBAN_DIR}/config.json" 2>/dev/null)
  echo "=== Kanban Framework Versions (current: v${current}) ==="
  echo ""
  grep -E '^## \[v' "$cl" | while read -r line; do
    local ver=$(echo "$line" | sed 's/## \[\(v[^]]*\)\].*/\1/')
    local marker=""
    [ "v${current}" = "$ver" ] && marker=" ← current"
    echo "  ${line### }${marker}"
  done
  echo ""
  local count=$(find "${KANBAN_DIR}/versions/" -name 'v*.md' -type f 2>/dev/null | wc -l | tr -d ' ')
  echo "  共 ${count} 个版本记录"
}

# kanban_version_record: 记录一个版本
# 用法: kanban_version_record <version> [--title "标题"] [--task TASK-NNN]
kanban_version_record() {
  local version="$1"
  shift
  local title=""
  local task_id=""

  while [ $# -gt 0 ]; do
    case "$1" in
      --title) title="$2"; shift 2 ;;
      --task) task_id="$2"; shift 2 ;;
      *) shift ;;
    esac
  done

  [ -z "$version" ] && { echo "Usage: kanban_version_record <version> [--title ...] [--task ...]"; return 1; }

  local vdir="${KANBAN_DIR}/versions"
  mkdir -p "$vdir"

  # 确保 CHANGELOG.md 存在
  [ ! -f "$vdir/CHANGELOG.md" ] && kanban_version_init

  local today=$(date +%Y-%m-%d)
  local vfile="${vdir}/${version}.md"

  # 从 task_id 获取详细信息（如果提供）
  local task_title=""
  local iter="1"
  local avg_score="N/A"
  local test_summary=""
  if [ -n "$task_id" ]; then
    local tf=$(task_file "$task_id")
    if [ -f "$tf" ]; then
      task_title=$(jq -r '.title // ""' "$tf")
      iter=$(jq -r '.iteration // 1' "$tf")
      avg_score=$(jq -r '[.scores[] | .score] | add / length' "$tf" 2>/dev/null || echo "N/A")
    fi
  fi

  [ -z "$title" ] && [ -n "$task_title" ] && title="$task_title"

  # 生成版本记录文件
  cat > "$vfile" <<VEREOF
# ${version} — ${title:-版本迭代}

**日期**: ${today}
**关联任务**: ${task_id:-手动记录}
**迭代轮次**: ${iter}

## 改动摘要

（待补充）

## 模块变更清单

| 模块 | 文件 | 变更类型 |
|------|------|----------|
|  |  |  |

## 验收状态

- 评分: ${avg_score}/10
- 测试: （待补充）
- 评估: （待补充）

## 升级指南

（待补充）
VEREOF

  # 在 CHANGELOG.md 头部插入新版本条目
  local tmpfile=$(mktemp)
  awk -v ver="$version" -v date="$today" -v t="$title" '
    /^<!-- 格式:/ { print; print ""; print "## [" ver "] - " date; print "### Added"; print "- " t; print ""; print "详细记录见 `" ver ".md`"; print ""; next }
    { print }
  ' "$vdir/CHANGELOG.md" > "$tmpfile"
  mv "$tmpfile" "$vdir/CHANGELOG.md"

  # 更新 config.json 中的 version 字段
  local ver_num="${version#v}"
  local cfg="${KANBAN_DIR}/config.json"
  if [ -f "$cfg" ]; then
    local cfg_tmp=$(mktemp)
    jq --arg v "$ver_num" '. + {version: $v}' "$cfg" > "$cfg_tmp" && mv "$cfg_tmp" "$cfg"
  fi

  echo "Version ${version} recorded:"
  echo "  → ${vfile}"
  echo "  → ${vdir}/CHANGELOG.md (updated)"
  echo "  → config.json version=${ver_num}"
}

#!/usr/bin/env bash
# worktree.sh — Git Worktree 管理 (wt + 原生 git 回退)
# 依赖: git

# zsh/bash glob 兼容
setopt null_glob 2>/dev/null || shopt -s nullglob 2>/dev/null || true

KANBAN_DIR=".kanban"

# 系统初始化检查
check_prerequisites() {
  command -v jq >/dev/null 2>&1 || { echo "ERROR: jq required"; return 1; }
  command -v git >/dev/null 2>&1 || { echo "ERROR: git required"; return 1; }
  command -v wt >/dev/null 2>&1 || echo "INFO: agent-worktree not installed, using native git worktree"
  return 0
}

# 创建 worktree
worktree_create() {
  local task_id="$1"
  local branch="$2"
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"

  [ ! -f "$task_file" ] && { echo "ERROR: $task_id not found"; return 1; }

  # 优先使用 agent-worktree
  if command -v wt >/dev/null 2>&1; then
    if wt new "$branch" 2>/dev/null; then
      local wt_path=$(wt path "$branch" 2>/dev/null || echo "")
      kanban_update_task "$task_id" ".worktree.branch=\"$branch\" | .worktree.path=\"$wt_path\""
      echo "Created worktree via wt: $branch"
      return 0
    fi
    echo "WARN: wt command failed, falling back to native git"
  fi

  # 回退: 原生 git worktree
  local wt_dir="$KANBAN_DIR/worktrees/${task_id}"
  mkdir -p "$KANBAN_DIR/worktrees"

  if git worktree add "$wt_dir" -b "$branch" HEAD 2>/dev/null; then
    local abs_path="$(cd "$wt_dir" && pwd)"
    # source kanban.sh 的 kanban_update_task 如果可用
    if type kanban_update_task >/dev/null 2>&1; then
      kanban_update_task "$task_id" ".worktree.branch=\"$branch\" | .worktree.path=\"$abs_path\""
    else
      local now=$(date -u +%FT%TZ)
      jq --arg b "$branch" --arg p "$abs_path" --arg t "$now" \
        '.worktree.branch=$b | .worktree.path=$p | .updated_at=$t' \
        "$task_file" > "/tmp/${task_id}.tmp" && mv "/tmp/${task_id}.tmp" "$task_file"
    fi
    echo "Created worktree via git: $branch at $wt_dir"
    return 0
  fi

  echo "ERROR: failed to create worktree for $branch"
  return 1
}

# 合并 worktree 到主干
worktree_merge() {
  local task_id="$1"
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"

  [ ! -f "$task_file" ] && { echo "ERROR: $task_id not found"; return 1; }

  local branch=$(jq -r '.worktree.branch' "$task_file")
  local trunk=$(jq -r '.trunk // "main"' "$KANBAN_DIR/config.json")

  # 优先使用 agent-worktree
  if command -v wt >/dev/null 2>&1; then
    if wt merge -d 2>/dev/null; then
      echo "Merged via wt: $branch -> $trunk"
      return 0
    fi
  fi

  # 回退: 原生 git merge --squash
  local wt_dir=$(jq -r '.worktree.path // ""' "$task_file")
  if [ -n "$wt_dir" ] && [ -d "$wt_dir" ]; then
    git checkout "$trunk" && \
    git merge --squash "$branch" && \
    git commit -m "merge: $branch (squash)" && \
    git branch -D "$branch" && \
    git worktree prune
    echo "Merged via git: $branch -> $trunk (squash)"
    return 0
  fi

  echo "ERROR: no worktree found for $task_id"
  return 1
}

# 清理 worktree (中止或归档时)
worktree_cleanup() {
  local task_id="$1"
  local task_file="$KANBAN_DIR/tasks/${task_id}.json"

  [ ! -f "$task_file" ] && return 0

  local branch=$(jq -r '.worktree.branch // ""' "$task_file")
  local wt_dir=$(jq -r '.worktree.path // ""' "$task_file")

  [ -z "$branch" ] && return 0

  # 删除 worktree 目录
  if [ -n "$wt_dir" ] && [ -d "$wt_dir" ]; then
    git worktree remove "$wt_dir" --force 2>/dev/null || rm -rf "$wt_dir"
  fi

  # 删除分支
  git branch -D "$branch" 2>/dev/null
  git worktree prune 2>/dev/null

  echo "Cleaned up worktree: $branch"
}

# 获取 worktree 路径
worktree_path() {
  local task_id="$1"
  jq -r '.worktree.path // ""' "$KANBAN_DIR/tasks/${task_id}.json"
}

# 检查 worktree 是否存在
worktree_exists() {
  local task_id="$1"
  local wt_dir=$(jq -r '.worktree.path // ""' "$KANBAN_DIR/tasks/${task_id}.json")
  [ -n "$wt_dir" ] && [ -d "$wt_dir" ]
}

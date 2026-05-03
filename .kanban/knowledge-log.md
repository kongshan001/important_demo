# Knowledge Log

项目经验沉淀，按编号递增。每条知识条目格式:

### K{NNN}: {标题}
- **分类**: 架构 / 流程 / 工具 / 踩坑 / 优化
- **来源**: TASK-NNN (iteration N)
- **描述**: {经验描述}

---

## 条目

### K001: kanban_update_task 需支持 --arg 传参
- **分类**: 踩坑
- **来源**: TASK-014 (iteration 2)
- **描述**: kanban_decide 中将变量直接拼入 jq 表达式字符串会导致 JSON 注入。使用 jq --arg 传参是安全的做法，但要求 kanban_update_task 支持 --arg/--argjson 额外参数。

---

### K002: shell 脚本中避免 sed 变量插值
- **分类**: 工具
- **来源**: TASK-014 (iteration 2)
- **描述**: kanban_knowledge_add 中使用 sed 插入多行文本，变量中的 & / \ 等特殊字符会破坏输出。改用 printf 构建文本 + awk 插入 + mktemp 原子写入更安全且可跨平台。

---

### K003: 新 agent 必须包含 skills frontmatter
- **分类**: 流程
- **来源**: TASK-014 (iteration 1)
- **描述**: 新增 agent 定义文件时必须包含 skills: [kanban] frontmatter 字段，与现有 agent 保持一致。缺少此字段会导致 agent 无法正确加载 kanban 技能上下文。

---

### K004: worktree_create 必须写入 task JSON 的 .worktree 字段
- **分类**: 架构
- **来源**: TASK-014 (归档清理失败)
- **描述**: TASK-014 归档时 worktree 无法自动清理，根因是 task JSON 中 `.worktree` 字段为 null。worktree_create 使用原生 git 路径时，kanban_update_task 写入了 worktree 内的 task JSON 文件而非主仓库的，导致主仓库 task JSON 始终缺少 worktree 元数据。后续 worktree_merge 和 worktree_cleanup 读取该字段失败，无法执行合并和清理。**修复方案**: worktree_create 在写入 task JSON 后必须验证写入成功，且写入路径应指向主仓库的 task JSON 而非 worktree 内的副本。

---

### K005: 归档流程必须验证 worktree 清理结果
- **分类**: 流程
- **来源**: TASK-014 (归档清理失败)
- **描述**: kanban_archive_task 调用 worktree_merge/worktree_cleanup 后没有验证清理是否成功。当 worktree 元数据缺失时，这两个函数静默失败，归档流程继续执行，导致残留的 worktree 目录和分支。**修复方案**: (1) 归档前强制检查 git worktree list 是否存在关联 worktree；(2) 清理失败时阻止归档并报错；(3) 分支命名已改为 feature/TASK-{id}（纯 ASCII），避免路径编码问题。

---

### K006: squash merge 时注意保护主仓库独有文件
- **分类**: 踩坑
- **来源**: TASK-014 (合并丢失文件)
- **描述**: TASK-014 的 worktree 基于早期 commit 创建，主仓库后来合入了 TASK-015（dashboard 迁移、workflow.json 修改等）。squash merge 时 worktree 分支没有这些变更，导致 workflow.json 和 knowledge-log.md 被覆盖或丢失。**修复方案**: squash merge 前用 git diff --stat 检查是否有主仓库文件被删除，关键配置文件（workflow.json、config.json）用 git checkout HEAD -- 恢复。

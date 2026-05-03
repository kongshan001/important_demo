// dashboard/js/components/KanbanBoard.js
import { ref, onMounted } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';
import { api } from '../utils/api.js';

export const KanbanBoard = {
  setup() {
    const tasks = ref([]);
    const loading = ref(true);
    const selectedTask = ref(null);
    const taskDetail = ref(null);

    const columns = [
      { key: 'plan', label: '⏳ PLAN', cssClass: 'column-plan' },
      { key: 'execute', label: '🔨 EXECUTE', cssClass: 'column-execute' },
      { key: 'evaluate', label: '🔍 EVALUATE', cssClass: 'column-evaluate' },
      { key: 'archive', label: '✅ ARCHIVE', cssClass: 'column-archive' },
    ];

    const getTasksForPhase = (phase) => {
      return tasks.value.filter(t => t.phase === phase);
    };

    const avgScore = (scores) => {
      if (!scores) return null;
      const values = Object.values(scores).map(s => typeof s === 'object' ? s.score : s);
      return (values.reduce((a, b) => a + b, 0) / values.length).toFixed(2);
    };

    const openDetail = async (task) => {
      try {
        taskDetail.value = await api.getTask(task.id);
        selectedTask.value = task.id;
      } catch (e) {
        console.error('Failed to load task detail', e);
      }
    };

    const closeDetail = () => {
      selectedTask.value = null;
      taskDetail.value = null;
    };

    const formatPhase = (phase) => {
      const map = { plan: 'Planning', execute: 'In Progress', evaluate: 'Evaluating', archive: 'Done' };
      return map[phase] || phase;
    };

    onMounted(async () => {
      try {
        tasks.value = await api.getTasks();
      } catch (e) {
        console.error('Failed to load tasks', e);
      } finally {
        loading.value = false;
      }
    });

    return { tasks, loading, columns, selectedTask, taskDetail, getTasksForPhase, avgScore, openDetail, closeDetail, formatPhase };
  },
  template: `
    <div v-if="loading" class="loading">Loading tasks...</div>
    <div v-else class="kanban-columns">
      <div v-for="col in columns" :key="col.key"
           class="kanban-column" :class="col.cssClass">
        <div class="column-header">
          <span>{{ col.label }}</span>
          <span class="column-count">{{ getTasksForPhase(col.key).length }}</span>
        </div>
        <div v-for="task in getTasksForPhase(col.key)" :key="task.id"
             class="task-card" @click="openDetail(task)">
          <div class="task-id">{{ task.id }}</div>
          <div class="task-title">{{ task.title }}</div>
          <div class="task-meta">
            <span class="task-badge" :class="'badge-' + task.phase">
              {{ formatPhase(task.phase) }}
              <template v-if="task.phase === 'archive' && avgScore(task.scores)">
                · {{ avgScore(task.scores) }}
              </template>
            </span>
            <div class="task-avatar">🤖</div>
          </div>
        </div>
        <div v-if="getTasksForPhase(col.key).length === 0" class="empty-state">
          No tasks
        </div>
      </div>

      <!-- 任务详情面板 -->
      <div v-if="taskDetail" class="task-detail-overlay">
        <button class="close-btn" @click="closeDetail">&times;</button>
        <h2>{{ taskDetail.id }} {{ taskDetail.title }}</h2>
        <p style="color:#999; font-size:0.8rem; margin-bottom:1rem;">{{ taskDetail.description }}</p>

        <div class="detail-section">
          <h4>Scores</h4>
          <div class="score-grid">
            <div v-for="(info, role) in taskDetail.scores" :key="role" class="score-card">
              <div class="role">{{ role }}</div>
              <div class="value">{{ typeof info === 'object' ? info.score : info }}</div>
            </div>
          </div>
        </div>

        <div class="detail-section" v-if="taskDetail.history && taskDetail.history.length">
          <h4>History</h4>
          <div class="history-timeline">
            <div v-for="(h, i) in taskDetail.history" :key="i" class="history-item">
              {{ h.phase }} <span v-if="h.iteration">(iter {{ h.iteration }})</span>
              · {{ h.status || h.type }}
            </div>
          </div>
        </div>

        <div class="detail-section" v-if="taskDetail.reports && taskDetail.reports.length">
          <h4>Evaluation Reports</h4>
          <details v-for="r in taskDetail.reports" :key="r.role" class="report-collapsible">
            <summary>{{ r.role }} ({{ r.score }})</summary>
            <div class="report-content">
              <pre>{{ JSON.stringify(r.report, null, 2) }}</pre>
            </div>
          </details>
        </div>
      </div>
    </div>
  `
};

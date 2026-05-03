// dashboard/js/composables/useTaskDetail.js
import { ref } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';
import { api } from '../utils/api.js';
import { useRealtime } from './useRealtime.js';

export function useTaskDetail() {
  const selectedTask = ref(null);
  const taskDetail = ref(null);
  const { onTaskUpdate } = useRealtime();

  let unsubTaskUpdate = null;

  const openDetail = async (task) => {
    try {
      taskDetail.value = await api.getTask(task.id);
      selectedTask.value = task.id;

      // Clean up old listener
      if (unsubTaskUpdate) unsubTaskUpdate();

      // Listen for task updates, auto-refresh detail
      unsubTaskUpdate = onTaskUpdate((update) => {
        // update is either a task array (from tasks:refresh) or { __reportsChanged }
        const shouldRefresh = update.__reportsChanged ||
          (Array.isArray(update) && update.some(t => t.id === selectedTask.value));
        if (shouldRefresh) {
          api.getTask(selectedTask.value).then(d => { taskDetail.value = d; }).catch(() => {});
        }
      });
    } catch (e) {
      console.error('Failed to load task detail', e);
    }
  };

  const closeDetail = () => {
    selectedTask.value = null;
    taskDetail.value = null;
    if (unsubTaskUpdate) { unsubTaskUpdate(); unsubTaskUpdate = null; }
  };

  return { selectedTask, taskDetail, openDetail, closeDetail };
}

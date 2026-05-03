// dashboard/js/composables/useTaskDetail.js
import { ref } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';
import { api } from '../utils/api.js';

export function useTaskDetail() {
  const selectedTask = ref(null);
  const taskDetail = ref(null);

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

  return {
    selectedTask,
    taskDetail,
    openDetail,
    closeDetail
  };
}

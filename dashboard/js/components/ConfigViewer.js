// dashboard/js/components/ConfigViewer.js
import { ref, onMounted, computed } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';
import { api } from '../utils/api.js';

function syntaxHighlight(json) {
  if (typeof json !== 'string') {
    json = JSON.stringify(json, null, 2);
  }
  json = json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return json.replace(
    /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
    (match) => {
      let cls = 'json-number';
      if (/^"/.test(match)) {
        if (/:$/.test(match)) {
          cls = 'json-key';
        } else {
          cls = 'json-string';
        }
      } else if (/true|false/.test(match)) {
        cls = 'json-bool';
      } else if (/null/.test(match)) {
        cls = 'json-null';
      }
      return '<span class="' + cls + '">' + match + '</span>';
    }
  );
}

export const ConfigViewer = {
  setup() {
    const config = ref(null);
    const workflow = ref(null);
    const taskFiles = ref([]);
    const selectedTab = ref('config');
    const loading = ref(true);

    const currentData = computed(() => {
      if (selectedTab.value === 'config') return config.value;
      if (selectedTab.value === 'workflow') return workflow.value;
      const task = taskFiles.value.find(t => t.id === selectedTab.value);
      return task ? task.data : null;
    });

    const highlightedJSON = computed(() => {
      return currentData.value ? syntaxHighlight(currentData.value) : '';
    });

    const tabs = computed(() => {
      const base = [
        { key: 'config', label: 'config.json' },
        { key: 'workflow', label: 'workflow.json' },
      ];
      taskFiles.value.forEach(t => {
        base.push({ key: t.id, label: t.id + '.json' });
      });
      return base;
    });

    onMounted(async () => {
      try {
        const [configData, workflowData, tasksData] = await Promise.all([
          api.getConfig(),
          api.getWorkflow(),
          api.getTasks(),
        ]);
        config.value = configData;
        workflow.value = workflowData;

        // 只加载已归档（已完成）的任务 JSON
        const archived = tasksData.filter(t => t.phase === 'archive').slice(0, 5);
        const details = await Promise.all(archived.map(t => api.getTask(t.id)));
        taskFiles.value = details.map(d => ({ id: d.id, data: d }));
      } catch (e) {
        console.error('Failed to load config data', e);
      } finally {
        loading.value = false;
      }
    });

    return { loading, selectedTab, tabs, highlightedJSON };
  },
  template: `
    <div v-if="loading" class="loading">Loading config...</div>
    <div v-else>
      <div class="config-tabs">
        <button v-for="tab in tabs" :key="tab.key"
                class="config-tab" :class="{ active: selectedTab === tab.key }"
                @click="selectedTab = tab.key">
          {{ tab.label }}
        </button>
      </div>
      <div class="json-viewer" v-html="highlightedJSON"></div>
    </div>
  `
};

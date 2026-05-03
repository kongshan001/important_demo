// dashboard/js/components/ConfigViewer.js
import { ref, onMounted, computed } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';
import { api } from '../utils/api.js';
import { useRealtime } from '../composables/useRealtime.js';

function renderJSON(value, depth) {
  if (depth === undefined) depth = 0;

  if (value === null) {
    return '<span class="json-null">null</span>';
  }
  if (typeof value === 'boolean') {
    return '<span class="json-bool">' + value + '</span>';
  }
  if (typeof value === 'number') {
    return '<span class="json-number">' + value + '</span>';
  }
  if (typeof value === 'string') {
    const escaped = value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    return '<span class="json-string">"' + escaped + '"</span>';
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return '<span class="json-bracket">[]</span>';
    }
    const items = value.map((item, i) => {
      const comma = i < value.length - 1 ? ',' : '';
      return '<div style="padding-left:' + ((depth + 1) * 16) + 'px">' + renderJSON(item, depth + 1) + comma + '</div>';
    });
    return '<span class="json-collapsible" data-collapsible="true">' +
      '<span class="json-toggle"></span>' +
      '<span class="json-bracket">[</span>' +
      '<span class="json-summary"> ' + value.length + ' items </span>' +
      '<span class="json-children">' + items.join('') + '</span>' +
      '<div style="padding-left:' + (depth * 16) + 'px"><span class="json-bracket">]</span></div>' +
      '</span>';
  }

  if (typeof value === 'object') {
    const keys = Object.keys(value);
    if (keys.length === 0) {
      return '<span class="json-bracket">{}</span>';
    }
    const items = keys.map((key, i) => {
      const comma = i < keys.length - 1 ? ',' : '';
      const escapedKey = key.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return '<div style="padding-left:' + ((depth + 1) * 16) + 'px">' +
        '<span class="json-key">"' + escapedKey + '"</span>: ' +
        renderJSON(value[key], depth + 1) + comma +
        '</div>';
    });
    return '<span class="json-collapsible" data-collapsible="true">' +
      '<span class="json-toggle"></span>' +
      '<span class="json-bracket">{</span>' +
      '<span class="json-summary"> ' + keys.length + ' keys </span>' +
      '<span class="json-children">' + items.join('') + '</span>' +
      '<div style="padding-left:' + (depth * 16) + 'px"><span class="json-bracket">}</span></div>' +
      '</span>';
  }

  // Fallback
  const escaped = String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return escaped;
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
      return currentData.value ? renderJSON(currentData.value, 0) : '';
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

    // Event delegation for collapsible toggle
    const handleJSONClick = (e) => {
      const collapsible = e.target.closest('.json-collapsible');
      if (collapsible) {
        e.stopPropagation();
        collapsible.classList.toggle('json-collapsed');
      }
    };

    onMounted(async () => {
      const { onConfigChanged } = useRealtime();
      try {
        const [configData, workflowData, tasksData] = await Promise.all([
          api.getConfig(),
          api.getWorkflow(),
          api.getTasks(),
        ]);
        config.value = configData;
        workflow.value = workflowData;

        // Only load archived (completed) task JSONs
        const archived = tasksData.filter(t => t.phase === 'archive').slice(0, 5);
        const details = await Promise.all(archived.map(t => api.getTask(t.id)));
        taskFiles.value = details.map(d => ({ id: d.id, data: d }));

        // Register real-time config change listener
        onConfigChanged((data) => {
          if (data.file === 'config.json') config.value = data.data;
          if (data.file === 'workflow.json') workflow.value = data.data;
        });
      } catch (e) {
        console.error('Failed to load config data', e);
      } finally {
        loading.value = false;
      }
    });

    return { loading, selectedTab, tabs, highlightedJSON, handleJSONClick };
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
      <div class="json-viewer" v-html="highlightedJSON" @click="handleJSONClick"></div>
    </div>
  `
};

// dashboard/js/app.js
import { createApp, ref, computed, onMounted } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';
import { api } from './utils/api.js';
import { KanbanBoard } from './components/KanbanBoard.js';
import { ConfigViewer } from './components/ConfigViewer.js';
import { DocReader } from './components/DocReader.js';

const app = createApp({
  setup() {
    const currentRoute = ref(window.location.hash.slice(1) || '/board');
    const stats = ref({ completed: 0, active: 0 });

    const navItems = [
      { path: '/board', label: 'Board', icon: '🏗' },
      { path: '/config', label: 'Config', icon: '⚙' },
      { path: '/docs', label: 'Docs', icon: '📄' },
    ];

    window.addEventListener('hashchange', () => {
      currentRoute.value = window.location.hash.slice(1) || '/board';
    });

    const currentComponent = computed(() => {
      if (currentRoute.value === '/config') return 'config-viewer';
      if (currentRoute.value === '/docs') return 'doc-reader';
      return 'kanban-board';
    });

    const breadcrumbPage = computed(() => {
      const item = navItems.find(n => n.path === currentRoute.value);
      return item ? item.label : 'Board';
    });

    onMounted(async () => {
      try {
        const tasks = await api.getTasks();
        stats.value.completed = tasks.filter(t => t.status === 'archived' || t.phase === 'archive').length;
        stats.value.active = tasks.filter(t => t.status !== 'archived' && t.phase !== 'archive').length;
      } catch (e) { /* ignore */ }
    });

    return { currentRoute, currentComponent, navItems, stats, breadcrumbPage };
  },
  template: `
    <div style="display:flex;">
      <aside class="sidebar">
        <div class="sidebar-header">
          <h1>📋 Kanban Dashboard</h1>
          <small>important_demo</small>
        </div>
        <nav class="sidebar-nav">
          <a v-for="item in navItems" :key="item.path"
             :href="'#' + item.path"
             class="nav-item" :class="{ active: currentRoute === item.path }">
            {{ item.icon }} {{ item.label }}
          </a>
        </nav>
        <div class="sidebar-footer">
          {{ stats.completed }} completed · {{ stats.active }} active
        </div>
      </aside>
      <main class="main-content">
        <div class="top-bar">
          <div class="breadcrumb">
            Dashboard <span class="sep">/</span>
            <span class="current">{{ breadcrumbPage }}</span>
          </div>
        </div>
        <div class="content-area">
          <component :is="currentComponent"></component>
        </div>
      </main>
    </div>
  `
});

app.component('kanban-board', KanbanBoard);
app.component('config-viewer', ConfigViewer);
app.component('doc-reader', DocReader);
app.mount('#app');

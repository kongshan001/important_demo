// dashboard/js/app.js
import { createApp, ref, computed, onMounted, watch } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';
import { api } from './utils/api.js';
import { KanbanBoard } from './components/KanbanBoard.js';
import { ConfigViewer } from './components/ConfigViewer.js';
import { DocReader } from './components/DocReader.js';
import { useRealtime } from './composables/useRealtime.js';

const app = createApp({
  setup() {
    const currentRoute = ref(window.location.hash.slice(1) || '/board');
    const stats = ref({ completed: 0, active: 0 });

    // Theme management
    const isDark = ref(false);

    const initTheme = () => {
      const stored = localStorage.getItem('dashboard-theme');
      if (stored) {
        isDark.value = stored === 'dark';
      } else {
        isDark.value = window.matchMedia('(prefers-color-scheme: dark)').matches;
      }
      applyTheme();
    };

    const applyTheme = () => {
      document.documentElement.setAttribute('data-theme', isDark.value ? 'dark' : 'light');
    };

    const toggleTheme = () => {
      isDark.value = !isDark.value;
      localStorage.setItem('dashboard-theme', isDark.value ? 'dark' : 'light');
      applyTheme();
    };

    // Sidebar state for mobile
    const sidebarOpen = ref(false);

    const toggleSidebar = () => {
      sidebarOpen.value = !sidebarOpen.value;
    };

    const closeSidebar = () => {
      sidebarOpen.value = false;
    };

    const navItems = [
      { path: '/board', label: 'Board', icon: '\u{1F3D7}' },
      { path: '/config', label: 'Config', icon: '\u{2699}' },
      { path: '/docs', label: 'Docs', icon: '\u{1F4C4}' },
    ];

    const { connectionStatus, connect, fetchInitialData, tasks } = useRealtime();

    // stats from useRealtime tasks
    watch(tasks, (newTasks) => {
      stats.value.completed = newTasks.filter(t => t.status === 'archived' || t.phase === 'archive').length;
      stats.value.active = newTasks.filter(t => t.status !== 'archived' && t.phase !== 'archive').length;
    }, { immediate: true });

    window.addEventListener('hashchange', () => {
      currentRoute.value = window.location.hash.slice(1) || '/board';
      closeSidebar();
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
      initTheme();
      try {
        await fetchInitialData();
        connect();
      } catch (e) { /* ignore */ }
    });

    return {
      currentRoute, currentComponent, navItems, stats, breadcrumbPage,
      isDark, toggleTheme,
      sidebarOpen, toggleSidebar, closeSidebar,
      connectionStatus
    };
  },
  template: `
    <div style="display:flex;">
      <aside class="sidebar" :class="{ 'sidebar-open': sidebarOpen }">
        <div class="sidebar-header">
          <h1>\u{1F4CB} Kanban Dashboard</h1>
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
      <div class="sidebar-overlay" :class="{ visible: sidebarOpen }" @click="closeSidebar"></div>
      <main class="main-content">
        <div class="top-bar">
          <div style="display:flex; align-items:center; gap:0.5rem;">
            <button class="hamburger-btn" @click="toggleSidebar" aria-label="Toggle sidebar">☰</button>
            <div class="breadcrumb">
              Dashboard <span class="sep">/</span>
              <span class="current">{{ breadcrumbPage }}</span>
            </div>
          </div>
          <div class="top-actions">
            <span class="connection-status" :class="connectionStatus">
              {{ connectionStatus === 'connected' ? 'Live' : connectionStatus === 'error' ? 'Reconnecting...' : 'Offline' }}
            </span>
            <button class="theme-toggle" @click="toggleTheme" :title="isDark ? 'Switch to light theme' : 'Switch to dark theme'" aria-label="Toggle theme">
              <svg v-if="isDark" viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26 5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z"/></svg>
              <svg v-else viewBox="0 0 24 24"><path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58a.996.996 0 0 0-1.41 0 .996.996 0 0 0 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37a.996.996 0 0 0-1.41 0 .996.996 0 0 0 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0a.996.996 0 0 0 0-1.41l-1.06-1.06zm1.06-10.96a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06zM7.05 18.36a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06z"/></svg>
            </button>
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

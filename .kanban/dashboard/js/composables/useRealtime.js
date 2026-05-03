// dashboard/js/composables/useRealtime.js
// EventSource singleton composable for SSE real-time updates.
//
// Server-side events (see server.js /api/events):
//   connected       -> { time }            connection established
//   tasks:refresh   -> { created, updated, archived }  task ID diff
//   reports:changed -> { filename }        a report file changed
//   config:changed  -> <parsed JSON>       config.json or workflow.json changed
//
// The composable exposes:
//   - tasks            (readonly ref)  shared task array
//   - connectionStatus (readonly ref)  'disconnected' | 'connecting' | 'connected' | 'error'
//   - connect(), disconnect(), fetchInitialData()
//   - onTaskUpdate(cb) -> unsubscribe fn   fires on tasks:refresh OR reports:changed
//   - onConfigChanged(cb) -> unsubscribe fn  fires on config:changed

import { ref, readonly } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';

// ---------------------------------------------------------------------------
// Module-level singleton state (shared across all components)
// ---------------------------------------------------------------------------

const tasks = ref([]);
const connectionStatus = ref('disconnected');

let eventSource = null;
let taskUpdateListeners = [];
let configListeners = [];

// ---------------------------------------------------------------------------
// useRealtime composable
// ---------------------------------------------------------------------------

export function useRealtime() {

  // ---- Connection management ------------------------------------------------

  /**
   * Open an EventSource connection to /api/events.
   * If a connection already exists this is a no-op.
   */
  const connect = () => {
    if (eventSource) return; // singleton -- already connected or connecting

    connectionStatus.value = 'connecting';
    eventSource = new EventSource('/api/events');

    // -- connected --
    eventSource.addEventListener('connected', () => {
      connectionStatus.value = 'connected';
    });

    // -- tasks:refresh (server sends full task array after file change) --
    eventSource.addEventListener('tasks:refresh', (e) => {
      try {
        const data = JSON.parse(e.data);
        if (Array.isArray(data)) {
          tasks.value = data;
        }
        taskUpdateListeners.forEach(fn => fn(data));
      } catch (err) {
        console.error('[useRealtime] Failed to parse tasks:refresh data', err);
      }
    });

    // -- reports:changed --
    eventSource.addEventListener('reports:changed', (e) => {
      try {
        const data = JSON.parse(e.data);
        // Notify task-update listeners so detail panels can refresh
        taskUpdateListeners.forEach(fn => fn({ __reportsChanged: true, filename: data.filename }));
      } catch (err) {
        console.error('[useRealtime] Failed to parse reports:changed data', err);
      }
    });

    // -- config:changed (carries full config or workflow JSON) --
    eventSource.addEventListener('config:changed', (e) => {
      try {
        const data = JSON.parse(e.data);
        configListeners.forEach(fn => fn(data));
      } catch (err) {
        console.error('[useRealtime] Failed to parse config:changed data', err);
      }
    });

    // -- error handling --
    eventSource.onerror = () => {
      // EventSource.readyState:
      //   0 = CONNECTING (will auto-retry)
      //   2 = CLOSED
      if (eventSource && eventSource.readyState === EventSource.CLOSED) {
        connectionStatus.value = 'error';
        // Clear the reference so a new connect() can retry later.
        eventSource = null;
      } else {
        // Still in reconnecting state -- mark as error but keep reference
        // so the browser's native retry continues.
        connectionStatus.value = 'error';
      }
    };

    eventSource.onopen = () => {
      connectionStatus.value = 'connected';
    };
  };

  /**
   * Close the EventSource connection and reset status.
   */
  const disconnect = () => {
    if (eventSource) {
      eventSource.close();
      eventSource = null;
    }
    connectionStatus.value = 'disconnected';
  };

  // ---- Initial data loading -------------------------------------------------

  /**
   * Fetch the full task list via REST API (GET /api/tasks).
   * Should be called once on app startup, followed by connect() to receive
   * incremental SSE updates.
   */
  const fetchInitialData = async () => {
    const res = await fetch('/api/tasks');
    if (!res.ok) {
      throw new Error(`API error: ${res.status}`);
    }
    tasks.value = await res.json();
  };

  // ---- Listener registration ------------------------------------------------

  /**
   * Register a callback fired on tasks:refresh or reports:changed events.
   * Returns an unsubscribe function.
   *
   * Callback receives the raw event payload:
   *   - tasks:refresh  -> { created: [], updated: [], archived: [] }
   *   - reports:changed -> { __reportsChanged: true, filename }
   */
  const onTaskUpdate = (callback) => {
    taskUpdateListeners.push(callback);
    return () => {
      taskUpdateListeners = taskUpdateListeners.filter(fn => fn !== callback);
    };
  };

  /**
   * Register a callback fired on config:changed events.
   * Returns an unsubscribe function.
   *
   * Callback receives the parsed config/workflow JSON object.
   */
  const onConfigChanged = (callback) => {
    configListeners.push(callback);
    return () => {
      configListeners = configListeners.filter(fn => fn !== callback);
    };
  };

  // ---- Public API -----------------------------------------------------------

  return {
    tasks: readonly(tasks),
    connectionStatus: readonly(connectionStatus),
    connect,
    disconnect,
    fetchInitialData,
    onTaskUpdate,
    onConfigChanged
  };
}

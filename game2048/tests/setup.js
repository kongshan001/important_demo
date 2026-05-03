'use strict';

/**
 * Test setup: provide browser API mocks for Node.js test environment.
 */

// localStorage mock
const store = {};
globalThis.localStorage = {
  getItem(key) {
    return key in store ? store[key] : null;
  },
  setItem(key, value) {
    store[key] = String(value);
  },
  removeItem(key) {
    delete store[key];
  },
  clear() {
    for (const key of Object.keys(store)) {
      delete store[key];
    }
  },
  get length() {
    return Object.keys(store).length;
  },
  key(index) {
    const keys = Object.keys(store);
    return keys[index] || null;
  },
};

// document mock (minimal for input.js tests)
if (typeof globalThis.document === 'undefined') {
  const listeners = {};
  globalThis.document = {
    addEventListener(type, fn) {
      if (!listeners[type]) listeners[type] = [];
      listeners[type].push(fn);
    },
    removeEventListener(type, fn) {
      if (listeners[type]) {
        listeners[type] = listeners[type].filter(f => f !== fn);
      }
    },
    get _listeners() {
      return listeners;
    },
  };
}

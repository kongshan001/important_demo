/**
 * @fileoverview Test setup file for Vitest.
 * Provides global mocks for browser APIs (localStorage, document).
 */

import { vi } from 'vitest';

// Mock localStorage
const store = {};
globalThis.localStorage = {
  getItem: vi.fn((key) => store[key] ?? null),
  setItem: vi.fn((key, value) => { store[key] = String(value); }),
  removeItem: vi.fn((key) => { delete store[key]; }),
  clear: vi.fn(() => { Object.keys(store).forEach((k) => delete store[k]); }),
  get length() { return Object.keys(store).length; },
  key: vi.fn((i) => Object.keys(store)[i] ?? null),
};

// Mock document for ui.js and main.js tests
if (typeof globalThis.document === 'undefined') {
  const createMockElement = (id) => ({
    id,
    textContent: '',
    className: '',
    innerHTML: '',
    childNodes: [],
    children: [],
    firstChild: null,
    style: {},
    appendChild: vi.fn(),
    removeChild: vi.fn(function (child) {
      const idx = this.children.indexOf(child);
      if (idx >= 0) this.children.splice(idx, 1);
      this.firstChild = this.children[0] || null;
      return child;
    }),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    getBoundingClientRect: vi.fn(() => ({ left: 0, top: 0, width: 480, height: 480 })),
    querySelector: vi.fn(),
    querySelectorAll: vi.fn(() => []),
  });

  globalThis.document = {
    getElementById: vi.fn((id) => createMockElement(id)),
    createElement: vi.fn((tag) => createMockElement(tag)),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    readyState: 'complete',
  };
}

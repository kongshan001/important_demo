import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Use the project root for test files
    include: ['test/**/*.test.js'],
  },
});

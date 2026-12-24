import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: { environment: 'node', globals: true, testTimeout: 180000, hookTimeout: 240000, include: ['tests/**/*.test.js'], pool: 'forks', fileParallelism: false },
});

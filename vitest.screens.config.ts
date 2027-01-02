import { defineConfig } from 'vitest/config';

// The whole app in a real browser, used with a finger. Each file has a browser of its own.
export default defineConfig({
  test: { include: ['tests/screens/**/*.test.ts'], globalSetup: 'tests/screens/setup.ts', testTimeout: 60_000, hookTimeout: 60_000, maxWorkers: 3, maxConcurrency: 3, sequence: { concurrent: true } },
});

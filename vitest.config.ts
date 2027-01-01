import { configDefaults, defineConfig } from 'vitest/config';

// The server has its own packages and its own tests.
export default defineConfig({ test: { exclude: [...configDefaults.exclude, 'server/**'] } });

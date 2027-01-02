import { configDefaults, defineConfig } from 'vitest/config';

// The server has its own packages and its own tests. The screens are tested in a browser: npm run test:screens.
export default defineConfig({ test: { exclude: [...configDefaults.exclude, 'server/**', 'tests/screens/**'] } });

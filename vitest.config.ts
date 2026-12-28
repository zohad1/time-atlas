import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      // This package throws outside a Next.js server build. Tests may import server code directly.
      'server-only': path.resolve(import.meta.dirname, 'tests/unit/server-only-stub.ts'),
    },
  },
  test: { include: ['tests/unit/**/*.test.ts'] },
});

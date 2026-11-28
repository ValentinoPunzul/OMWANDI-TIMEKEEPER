import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      // 'server-only' throws outside the React server build; stub it for unit tests.
      'server-only': path.resolve(__dirname, 'test/server-only-stub.ts'),
    },
  },
});

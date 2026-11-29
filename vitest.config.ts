import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // One worker keeps the run light; the suite is small.
    pool: 'forks',
    poolOptions: { forks: { singleFork: true } },
  },
});

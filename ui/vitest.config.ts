import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./tests/test-setup.ts'],
    include: [],
    passWithNoTests: true,
    restoreMocks: true,
    sequence: {
      shuffle: true,
    },
  },
});

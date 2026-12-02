import solid from '@solidjs/vite-plugin';
import { defineConfig } from 'vite-plus/test/config';

export default defineConfig({
  plugins: [solid()],
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
  },
});

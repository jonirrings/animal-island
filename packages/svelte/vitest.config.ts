import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite-plus/test/config';

export default defineConfig({
  plugins: [svelte({ hot: false })],
  resolve: {
    conditions: ['browser'],
  },
  test: {
    environment: 'jsdom',
    include: ['test/**/*.test.ts'],
    globals: true,
  },
});

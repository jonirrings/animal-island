import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite-plus/test/config';

export default defineConfig({
  plugins: [svelte()],
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
  },
});

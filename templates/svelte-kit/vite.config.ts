import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [sveltekit()],
  // 组件包在 workspace 内以源码 + dist 两种形态存在，预构建一次即可
  optimizeDeps: { exclude: ['@animal-island/svelte'] },
});

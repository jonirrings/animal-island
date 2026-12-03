import solid from '@solidjs/vite-plugin';
import { defineConfig } from 'vite-plus';

/**
 * Solid 2 组件库构建。
 *
 * peer 范围取 solid-js ^2.0.0，与 @animal-island/solid-icons 及 ui-sdk 一致（§7.1）。
 * 样式不打包。
 */
export default defineConfig({
  plugins: [solid()],
  build: {
    lib: {
      entry: {
        index: 'src/index.ts',
        'badge/index': 'src/badge/index.ts',
        'button/index': 'src/button/index.ts',
        'collapse/index': 'src/collapse/index.ts',
        'cursor/index': 'src/cursor/index.ts',
        'modal/index': 'src/modal/index.ts',
        'typewriter/index': 'src/typewriter/index.ts',
      },
      formats: ['es'],
    },
    rollupOptions: {
      external: [
        'solid-js',
        'solid-js/web',
        '@solidjs/web',
        '@animal-island/solid-icons',
        '@animal-island/core',
      ],
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src',
        entryFileNames: '[name].js',
        chunkFileNames: '[name].js',
      },
    },
    sourcemap: true,
    minify: false,
    target: 'es2020',
  },
});

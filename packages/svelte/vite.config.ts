import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite-plus';

/**
 * Svelte 5 组件库构建。
 *
 * peer 取 svelte >=5.33：需要 `$props.id()` 提供 SSR 安全的组件级 id（§7.1）。
 */
export default defineConfig({
  plugins: [svelte()],
  build: {
    lib: {
      entry: {
        index: 'src/index.ts',
        'badge/index': 'src/badge/index.ts',
        'avatar/index': 'src/avatar/index.ts',
        'footer/index': 'src/footer/index.ts',
        'input/index': 'src/input/index.ts',
        'divider/index': 'src/divider/index.ts',
        'title/index': 'src/title/index.ts',
        'no-data/index': 'src/no-data/index.ts',
        'skeleton/index': 'src/skeleton/index.ts',
        'progress/index': 'src/progress/index.ts',
        'tag/index': 'src/tag/index.ts',
        'tabs/index': 'src/tabs/index.ts',
        'card/index': 'src/card/index.ts',
        'background/index': 'src/background/index.ts',
        'scrollbar/index': 'src/scrollbar/index.ts',
        'button/index': 'src/button/index.ts',
        'collapse/index': 'src/collapse/index.ts',
        'cursor/index': 'src/cursor/index.ts',
        'modal/index': 'src/modal/index.ts',
        'typewriter/index': 'src/typewriter/index.ts',
        'back-top/index': 'src/back-top/index.ts',
        'image/index': 'src/image/index.ts',
        'table/index': 'src/table/index.ts',
        'carousel/index': 'src/carousel/index.ts',
        'pagination/index': 'src/pagination/index.ts',
        'time/index': 'src/time/index.ts',
        'code-block/index': 'src/code-block/index.ts',
        'checkbox/index': 'src/checkbox/index.ts',
        'radio/index': 'src/radio/index.ts',
        'switch/index': 'src/switch/index.ts',
        'rate/index': 'src/rate/index.ts',
        'loading/index': 'src/loading/index.ts',
        'countdown/index': 'src/countdown/index.ts',
        'count-up/index': 'src/count-up/index.ts',
        'tooltip/index': 'src/tooltip/index.ts',
        'drawer/index': 'src/drawer/index.ts',
        'select/index': 'src/select/index.ts',
        'time-picker/index': 'src/time-picker/index.ts',
        'date-picker/index': 'src/date-picker/index.ts',
        'calendar/index': 'src/calendar/index.ts',
        'upload/index': 'src/upload/index.ts',
        'form/index': 'src/form/index.ts',
        'chart/index': 'src/chart/index.ts',
        'notification/index': 'src/notification/index.ts',
      },
      formats: ['es'],
    },
    rollupOptions: {
      // 用正则而不是字符串：编译后的组件会 import `svelte/internal/client/...`，
      // 只写 'svelte/internal' 挡不住，会把整份运行时打进产物。
      external: [
        /^svelte(\/|$)/,
        /^@animal-island\/svelte-icons(\/|$)/,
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

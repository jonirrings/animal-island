import { defineConfig } from 'vite-plus';

/**
 * React 组件库构建。
 *
 * preserveModules 让 dist 的目录结构等于 src 的目录结构，因此 `exports` 里的
 * `./*` 子路径映射（dist/<component>/index.js）就是公共 API（PORTING-PLAN §4.1）。
 *
 * 图标包与 react 走 external：图标独立演进，peer + external 不重复打包，也不锁死版本（D5）。
 * messages 相反，必须内联 —— 它携带默认文案，缺席就等于界面残缺（§6.6）。
 */
export default defineConfig({
  build: {
    lib: {
      // 显式列出每个子路径入口：`exports` 的 `./*` 指向 dist/<component>/index.js，
      // 而纯 re-export 的 index.ts 会被 tree-shaking 折叠掉，必须作为 entry 声明。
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
        'notification/index': 'src/notification/index.ts',
      },
      formats: ['es'],
    },
    rollupOptions: {
      // core 走 external：它是可选的独立包，四个框架包共享，不能各自内联一份。
      // messages 故意不在列表里：它携带默认文案，必须构建期内联（§6.6）。
      external: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        '@animal-island/react-icons',
        '@animal-island/core',
      ],
      // 不折叠模块边界：保持 src/<component>/index.ts 这类入口单独输出，
      // 因为 exports 的 `./*` 子路径就指向 dist/<component>/index.js。
      preserveEntrySignatures: 'strict',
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

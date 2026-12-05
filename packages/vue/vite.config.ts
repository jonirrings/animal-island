import vue from '@vitejs/plugin-vue';
import { existsSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vite-plus';

/**
 * Vue 组件库构建。
 *
 * 与 React 包同构：preserveModules 保持 src 目录结构，`exports` 的 `./*` 指向
 * dist/<component>/index.js。样式不打包（组件包对样式零依赖，§4.1）。
 */
// @vue/compiler-sfc 依赖 TypeScript 的 JS API 读取导入类型的声明；
// 本仓的 typescript@7 是原生编译器，没有 `lib/typescript.js`，compiler-sfc 拿不到 fs，
// 会报 "No fs option provided to compileScript"。这里显式注入读写实现，
// 让 defineProps<ImportedType>() 可以解析，工具链不变。
const scriptFs = {
  fileExists(file: string) {
    return existsSync(file);
  },
  readFile(file: string) {
    try {
      return readFileSync(file, 'utf8');
    } catch {
      return undefined;
    }
  },
};

export default defineConfig({
  plugins: [vue({ script: { fs: scriptFs } })],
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
      external: ['vue', '@animal-island/vue-icons', '@animal-island/core'],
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

import vue from '@vitejs/plugin-vue';
import { existsSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vite-plus/test/config';

// 同 vite.config.ts：typescript@7 没有 compiler-sfc 依赖的 JS API，
// 显式注入 fs 才能解析 defineProps 里引用的导入类型。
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
  test: {
    environment: 'jsdom',
    include: ['test/**/*.test.ts'],
    globals: true,
  },
});

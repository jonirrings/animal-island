import { defineConfig } from 'vite-plus/test/config';

/**
 * tests 包内的纯 Node 单测（当前只有 icons 的体积基线）。
 *
 * 只 include icons：specs/*.spec.ts 是 Playwright 的，不能被 vitest 捡走。
 * 跨框架契约测试配置在 playwright.config.ts。
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['icons/**/*.test.ts'],
  },
});

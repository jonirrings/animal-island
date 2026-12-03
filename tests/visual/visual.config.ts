import { defineConfig, devices } from '@playwright/test';

/**
 * 视觉回归（PORTING-PLAN §8.1 / §9 P1）。
 *
 * 与契约测试分开配置：契约测试断言 DOM 语义，这里只比像素。
 * 截图基线由本仓当前的 fixtures 产生，因此它锁定的是「新包自身的视觉不再漂移」；
 * 与旧 React 版的跨库对比无法自动进行（类名体系不同），列为 P1 的人工复核项。
 */
const FRAMEWORKS = ['react', 'vue', 'solid', 'svelte'] as const;

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.ts',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: [['list']],
  expect: {
    toHaveScreenshot: {
      // 动画只在入场时出现（badge zoom-in），禁用后截图稳定。
      animations: 'disabled',
      maxDiffPixels: 0,
    },
  },
  use: {
    baseURL: 'http://localhost:5174',
    viewport: { width: 480, height: 320 },
    deviceScaleFactor: 1,
  },
  webServer: {
    command: 'pnpm exec vp dev --port 5174 --strictPort',
    cwd: '../fixtures',
    url: 'http://localhost:5174/react/',
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
  },
  projects: FRAMEWORKS.map((framework) => ({
    name: framework,
    use: { ...devices['Desktop Chrome'], framework },
  })),
});

import { defineConfig, devices } from '@playwright/test';

/**
 * 跨框架契约测试矩阵（PORTING-PLAN §8.1）。
 *
 * 同一份 spec 跑四个 project，每个 project 通过 `framework` 选择对应的 fixture 目录。
 * 一致性不靠人工纪律，靠这份矩阵（§2.4）。
 */
const FRAMEWORKS = ['react', 'vue', 'solid', 'svelte'] as const;

export default defineConfig({
  testDir: './specs',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? 'list' : [['list']],
  use: {
    baseURL: 'http://localhost:5174',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'pnpm exec vp dev --port 5174 --strictPort',
    cwd: './fixtures',
    url: 'http://localhost:5174/react/',
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
  },
  projects: FRAMEWORKS.map((framework) => ({
    name: framework,
    use: { ...devices['Desktop Chrome'], framework },
  })),
});

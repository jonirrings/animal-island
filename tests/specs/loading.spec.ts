import { classOf, expect, fixtureUrl, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Loading —— L1 契约（tools/contracts/contracts/loading.ts）。
 *
 * 两条硬约束：root 是 `role="status"` 的全屏遮罩；
 * 雪花参数确定性（同一次构建里同一组值，服务端与客户端不会各算一套）。
 */

test.describe('Loading 契约', () => {
  test('snow 形态：root 类名、role 与 50 片雪花', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'loading' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('role', 'status');
    expect(await classOf(page, '[data-part="root"]')).toContain('animal-loading');
    expect(await classOf(page, '[data-part="root"]')).toContain('animal-loading--snow');

    await expect(page.locator('[data-part="flake"]')).toHaveCount(50);
    await expect(page.locator('[data-part="snow"]')).toHaveCount(1);
    await expect(page.locator('[data-part="vignette"]')).toHaveCount(1);
    await expect(page.locator('[data-part="sailboat"]')).toHaveCount(0);
  });

  test('雪花参数确定性：每片的尺寸与位置都落在合理范围', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'loading' });

    const flakes = await page.locator('[data-part="flake"]').evaluateAll((nodes) =>
      nodes.map((node) => {
        const style = getComputedStyle(node as HTMLElement);
        return {
          left: (node as HTMLElement).style.left,
          duration: (node as HTMLElement).style.animationDuration,
          delay: (node as HTMLElement).style.animationDelay,
          width: (node as HTMLElement).style.width,
          radius: style.borderRadius,
        };
      }),
    );

    expect(flakes).toHaveLength(50);
    for (const flake of flakes) {
      // 尺寸 1–6px、时长 6–12s、负延迟（从周期中段起步）
      const size = Number.parseFloat(flake.width);
      expect(size).toBeGreaterThan(0.9);
      expect(size).toBeLessThan(6.1);
      const duration = Number.parseFloat(flake.duration);
      expect(duration).toBeGreaterThanOrEqual(6);
      expect(duration).toBeLessThanOrEqual(12);
      expect(Number.parseFloat(flake.delay)).toBeLessThanOrEqual(0);
      expect(flake.left).toMatch(/%$/);
      // 视觉上是圆点
      expect(flake.radius).toContain('%');
    }
  });

  test('circle 形态：渲染帆船、不渲染雪花，遮罩不淡入', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'loading', type: 'circle' });

    expect(await classOf(page, '[data-part="root"]')).toContain('animal-loading--circle');
    await expect(page.locator('[data-part="flake"]')).toHaveCount(0);
    await expect(page.locator('[data-part="snow"]')).toHaveCount(0);

    await expect(page.locator('[data-part="sailboat"]')).toHaveCount(1);
    await expect(page.locator('[data-part="boat"]')).toHaveCount(1);
    await expect(page.locator('[data-part="wave"]')).toHaveCount(1);

    // 本仓把 `.masking` 从类名改成 data-*；未进入退出阶段时两个状态都不该出现
    const root = page.locator('[data-part="root"]');
    await expect(root).not.toHaveAttribute('data-masking', '');
    await expect(root).not.toHaveAttribute('data-exiting', '');
  });

  test('showBoat=false 时 circle 只留遮罩', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'loading', type: 'circle', noBoat: '1' });

    await expect(page.locator('[data-part="root"]')).toHaveCount(1);
    await expect(page.locator('[data-part="sailboat"]')).toHaveCount(0);
  });

  test('有 tip 时渲染提示，无 tip 时保留读屏文案', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);

    await openFixture(page, fw, { c: 'loading', tip: '正在收拾小岛' });
    await expect(page.locator('[data-part="tip"]')).toHaveText('正在收拾小岛');
    await expect(page.locator('[data-part="srOnly"]')).toHaveCount(0);

    await openFixture(page, fw, { c: 'loading' });
    await expect(page.locator('[data-part="tip"]')).toHaveCount(0);
    await expect(page.locator('[data-part="srOnly"]')).toHaveText('加载中');
  });

  test('zIndex 写在内联样式上', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'loading', zIndex: '4321' });

    const zIndex = await page
      .locator('[data-part="root"]')
      .evaluate((node) => (node as HTMLElement).style.zIndex);
    expect(zIndex).toBe('4321');
  });

  test('inactive 且未显示过时不渲染', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    // 不用 openFixture：它要等一个带 animal- 类名的元素出现，而这个用例
    // 期望什么都不渲染，等下去只会超时。
    await page.goto(fixtureUrl(fw, { c: 'loading', inactive: '1' }));
    // 给挂载与首轮 effect 一点时间，确认它确实一直不渲染
    await page.waitForTimeout(300);

    await expect(page.locator('[data-part="root"]')).toHaveCount(0);
  });
});

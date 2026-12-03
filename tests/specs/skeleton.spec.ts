import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Skeleton —— L0 契约（tools/contracts/contracts/skeleton.ts）。
 *
 * 四个导出共用一个 block；变体与动画分别用修饰符和 data-active 表达。
 */

test.describe('Skeleton 契约', () => {
  test('根元素带块类名、变体修饰符与 data-part', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'skeleton', variant: 'rect' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-part', 'root');
    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-skeleton animal-skeleton--rect',
    );
  });

  test('active 用 data-active 表达，不产生 --active 类名', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'skeleton' });
    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-active', '');

    await openFixture(page, fw, { c: 'skeleton', noActive: '1' });
    await expect(page.locator('[data-part="root"]')).not.toHaveAttribute('data-active', '');
    expect(await classOf(page, '[data-part="root"]')).not.toContain('animal-skeleton--active');
  });

  test('text 变体按 width / heightValue 生成尺寸', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'skeleton', width: '123px', heightValue: '17px' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveCSS('width', '123px');
    await expect(root).toHaveCSS('height', '17px');
  });

  test('circle 变体宽高相等', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'skeleton', variant: 'circle', widthValue: '60px' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveCSS('width', '60px');
    await expect(root).toHaveCSS('height', '60px');
  });

  test('paragraph 变体按 rows 渲染行', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'skeleton', variant: 'paragraph', rows: '4' });

    await expect(page.locator('[data-part="line"]')).toHaveCount(4);
    expect(await classOf(page, '[data-part="line"]')).toContain('animal-skeleton__line');
  });

  test('预设组件共用 animal-skeleton block', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    for (const [preset, modifier] of [
      ['button', 'animal-skeleton--btn'],
      ['input', 'animal-skeleton--input'],
      ['avatar', 'animal-skeleton--avatar'],
    ] as const) {
      await openFixture(page, fw, { c: 'skeleton', preset });
      expect(await classOf(page, '[data-part="root"]')).toContain(modifier);
      expect(await classOf(page, '[data-part="root"]')).toContain('animal-skeleton');
    }
  });

  test('骨架屏自身 aria-hidden，不打断朗读', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'skeleton' });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('aria-hidden', 'true');
  });
});

import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Scrollbar —— L0 契约（tools/contracts/contracts/scrollbar.ts）。
 *
 * 只替换原生滚动条外观：class / data-* / CSS 变量是契约，滚动行为本身交给浏览器。
 */

test.describe('Scrollbar 契约', () => {
  test('根元素类名：块 → direction，data-part 与 tabindex', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'scrollbar', direction: 'both' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-part', 'root');
    await expect(root).toHaveAttribute('tabindex', '0');
    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-scrollbar animal-scrollbar--both',
    );
  });

  test('尺寸与滑块样式走内联变量', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'scrollbar', height: '100px', thumbSize: '12', thumbColor: 'rgb(1, 2, 3)' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveCSS('height', '100px');
    const vars = await root.evaluate((el) => ({
      size: getComputedStyle(el).getPropertyValue('--animal-scrollbar-size').trim(),
      thumb: getComputedStyle(el).getPropertyValue('--animal-scrollbar-thumb').trim(),
    }));
    expect(vars.size).toBe('12px');
    expect(vars.thumb).toBe('rgb(1, 2, 3)');
  });

  test('thumbSize=0 用 data-hidden，不产生 --hidden 类名', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'scrollbar', thumbSize: '0' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-hidden', '');
    expect(await classOf(page, '[data-part="root"]')).not.toContain('animal-scrollbar--hidden');
  });

  test('负的 thumbSize 按 0 处理', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'scrollbar', thumbSize: '-4' });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-hidden', '');
    const size = await page
      .locator('[data-part="root"]')
      .evaluate((el) => getComputedStyle(el).getPropertyValue('--animal-scrollbar-size').trim());
    expect(size).toBe('0px');
  });

  test('showTrack 用 data-show-track', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'scrollbar', showTrack: '1' });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-show-track', '');
  });

  test('内容超出时可滚动（行为交给浏览器）', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'scrollbar', height: '120px', width: '200px' });

    const scrollable = await page.locator('[data-part="root"]').evaluate((el) => ({
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
      overflowY: getComputedStyle(el).overflowY,
    }));
    expect(scrollable.scrollHeight).toBeGreaterThan(scrollable.clientHeight);
    expect(scrollable.overflowY).toBe('auto');
  });

  test('direction=horizontal 时只允许横向滚动', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'scrollbar', direction: 'horizontal' });

    const overflow = await page
      .locator('[data-part="root"]')
      .evaluate((el) => ({
        x: getComputedStyle(el).overflowX,
        y: getComputedStyle(el).overflowY,
      }));
    expect(overflow.x).toBe('auto');
    expect(overflow.y).toBe('hidden');
  });
});

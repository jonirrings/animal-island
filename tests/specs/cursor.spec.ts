import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Cursor —— L0 契约（tools/contracts/contracts/cursor.ts）。
 *
 * force / scoped / raindrop 是 prop 派生的修饰符，不是 data-* 状态；
 * 状态与类名的分工在契约的 decision 里写明。
 */

test.describe('Cursor 契约', () => {
  test('根元素带块类名、修饰符与 data-part="root"', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'cursor' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-part', 'root');
    expect(await classOf(page, '[data-part="root"]')).toBe('animal-cursor animal-cursor--force');
  });

  test('forceAll=false 输出 --scoped 而不是 --force', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'cursor', scoped: '1' });

    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-cursor animal-cursor--scoped',
    );
  });

  test('type=raindrop 追加 --raindrop 修饰符', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'cursor', type: 'raindrop' });

    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-cursor animal-cursor--force animal-cursor--raindrop',
    );
  });

  test('children 原样渲染在 root 内', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'cursor', label: '光标区域' });

    await expect(page.locator('[data-part="root"]')).toHaveText('光标区域');
  });

  test('不产生框架专属属性', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'cursor' });

    const attributes = await page
      .locator('[data-part="root"]')
      .evaluate((el) => Array.from(el.attributes).map((attr) => attr.name));
    expect(attributes.filter((name) => /^data-(v|svelte)/.test(name))).toEqual([]);
  });
});

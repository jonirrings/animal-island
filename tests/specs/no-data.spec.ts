import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * NoData —— L0 契约（tools/contracts/contracts/no-data.ts）。
 *
 * 三级可见性（undefined 默认 / null 或 false 隐藏）与「extra 优先于 children」
 * 是两条必须逐字一致的语义。
 */

test.describe('NoData 契约', () => {
  test('根元素类名顺序：块 → size → variant 与 data-part', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'no-data', size: 'small', variant: 'simple' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-part', 'root');
    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-no-data animal-no-data--small animal-no-data--simple',
    );
  });

  test('默认标题是「暂无数据」，search 变体是「没有找到相关结果」', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'no-data' });
    await expect(page.locator('[data-part="title"]')).toHaveText('暂无数据');

    await openFixture(page, fw, { c: 'no-data', variant: 'search' });
    await expect(page.locator('[data-part="title"]')).toHaveText('没有找到相关结果');
  });

  test('title=null 隐藏标题，其他区块不受影响', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'no-data', noTitle: '1' });

    await expect(page.locator('[data-part="title"]')).toHaveCount(0);
    await expect(page.locator('[data-part="artwork"]')).toHaveCount(1);
  });

  test('内置插画是 aria-hidden 的装饰', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'no-data' });

    const artwork = page.locator('[data-part="artwork"]');
    await expect(artwork).toHaveAttribute('aria-hidden', 'true');
    await expect(artwork).not.toHaveAttribute('data-custom-icon', '');
    // 内置插画来自图标包，不保证把 data-* 透传到 svg 上，因此按类名断言。
    await expect(page.locator('.animal-no-data__scene-icon')).toHaveCount(1);
  });

  test('bordered 用 data-bordered 表达，不产生 --bordered 类名', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'no-data', bordered: '1' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-bordered', '');
    expect(await classOf(page, '[data-part="root"]')).not.toContain('animal-no-data--bordered');
  });

  test('description 缺省不渲染，传入时渲染', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'no-data' });
    await expect(page.locator('[data-part="description"]')).toHaveCount(0);

    await openFixture(page, fw, { c: 'no-data', withDescription: '1', description: '__desc__' });
    await expect(page.locator('[data-part="description"]')).toHaveText('__desc__');
  });

  test('extra 渲染在 actions 里', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'no-data', withExtra: '1' });

    await expect(page.locator('[data-part="actions"]')).toContainText('重试');
    await expect(page.locator('[data-part="actions"] button')).toHaveCount(1);
  });

  test('裸 DOM 仍可读（无样式可用性）', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'no-data', nostyles: '1' });

    await expect(page.locator('[data-part="root"]')).toBeVisible();
    await expect(page.locator('[data-part="title"]')).toHaveText('暂无数据');
  });
});

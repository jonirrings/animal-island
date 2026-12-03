import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Title —— L0 契约（tools/contracts/contracts/title.ts）。
 *
 * 尺寸与颜色是修饰符；三种 variant 的装饰结构不同，只有当前 variant 的 part 存在。
 */

test.describe('Title 契约', () => {
  test('根元素类名顺序：块 → size → variant', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'title', size: 'large', variant: 'ribbon' });

    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-title animal-title--large animal-title--ribbon',
    );
  });

  test('ribbon 的装饰层齐全且是 aria-hidden', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'title', variant: 'ribbon' });

    await expect(page.locator('[data-part="ribbonBack"]')).toHaveCount(2);
    await expect(page.locator('[data-part="ribbonFold"]')).toHaveCount(2);
    await expect(page.locator('[data-part="ribbonFront"]')).toHaveCount(1);
    await expect(page.locator('[data-part="ribbonText"]')).toHaveText('标题');

    const hidden = await page
      .locator('[data-part="ribbon"] > [aria-hidden="true"]')
      .count();
    expect(hidden).toBe(5);
  });

  test('layer 只有 layer > layerFront', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'title', variant: 'layer' });

    await expect(page.locator('[data-part="layer"]')).toHaveCount(1);
    await expect(page.locator('[data-part="layerFront"]')).toHaveText('标题');
    await expect(page.locator('[data-part="ribbon"]')).toHaveCount(0);
  });

  test('tab 只有 tab > tabText', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'title', variant: 'tab' });

    await expect(page.locator('[data-part="tab"]')).toHaveCount(1);
    await expect(page.locator('[data-part="tabText"]')).toHaveText('标题');
  });

  test('color 是非 default 时的颜色修饰符，落在装饰层', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'title', color: 'app-pink' });

    const ribbon = page.locator('[data-part="ribbon"]');
    expect(await classOf(page, '[data-part="ribbon"]')).toBe(
      'animal-title__ribbon animal-title--color-app-pink',
    );
    const front = await ribbon.evaluate((el) =>
      getComputedStyle(el).getPropertyValue('--rf').trim(),
    );
    expect(front).toBe('#f8a6b2');
  });

  test('color=default 不加颜色类名', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'title' });

    expect(await classOf(page, '[data-part="ribbon"]')).toBe('animal-title__ribbon');
  });

  test('尺寸渲染为对应字号', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'title', size: 'small' });

    await expect(page.locator('[data-part="root"]')).toHaveCSS('font-size', '14px');
  });

  test('不引样式时裸 DOM 文本仍可读', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'title', label: '裸标题', nostyles: '1' });

    await expect(page.locator('[data-part="root"]')).toContainText('裸标题');
  });
});

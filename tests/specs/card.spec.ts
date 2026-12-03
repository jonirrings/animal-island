import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Card —— L0 契约（tools/contracts/contracts/card.ts）。
 *
 * 类名顺序与「pattern 覆盖 color」的优先级是两条必须一致的规则。
 */

test.describe('Card 契约', () => {
  test('根元素类名：块 → type → color → pattern', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'card', type: 'dashed', color: 'app-blue', pattern: 'purple' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-part', 'root');
    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-card animal-card--dashed animal-card--color-app-blue animal-card--pattern-purple',
    );
  });

  test('color=default 与 pattern=none 不产生修饰符', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'card' });

    expect(await classOf(page, '[data-part="root"]')).toBe('animal-card animal-card--default');
  });

  test('hoverable 用 data-hoverable，不产生 --hoverable 类名', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'card', hoverable: '1' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-hoverable', '');
    expect(await classOf(page, '[data-part="root"]')).not.toContain('animal-card--hoverable');
    await expect(root).toHaveCSS('cursor', 'pointer');
  });

  test('pattern 覆盖 color 的背景', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'card', color: 'app-red', pattern: 'app-teal' });

    // pattern-app-teal 的底色是 #e8faf5；若 color 胜出会是 #fc736d
    const background = await page
      .locator('[data-part="root"]')
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(background).toBe('rgb(232, 250, 245)');
  });

  test('不引样式时裸 DOM 内容仍可读', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'card', label: '裸卡片', nostyles: '1' });

    await expect(page.locator('[data-part="root"]')).toContainText('裸卡片');
  });
});

import { expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Footer —— L0 契约（tools/contracts/contracts/footer.ts）。
 *
 * 两个要点：内容格式固定为 `© {year} {text}`，且不插入额外元素。
 */

test.describe('Footer 契约', () => {
  test('根元素带块类名与 data-part="root"', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'footer' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveClass(/animal-footer/);
    await expect(root).toBeVisible();
  });

  test('内容格式为 `© {year} {text}`', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'footer', year: '2024', text: '__rights__' });

    await expect(page.locator('[data-part="root"]')).toHaveText('© 2024 __rights__');
  });

  test('不渲染额外元素（只有文本）', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'footer', year: '2024' });

    const childElements = await page
      .locator('[data-part="root"]')
      .evaluate((el) => el.childElementCount);
    expect(childElements).toBe(0);
  });

  test('year 缺省时取当前年份', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'footer', text: 'x' });

    const thisYear = await page.evaluate(() => new Date().getFullYear());
    await expect(page.locator('[data-part="root"]')).toHaveText(`© ${thisYear} x`);
  });

  test('不引样式时裸 DOM 仍可读', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'footer', year: '2024', text: '裸页脚', nostyles: '1' });

    await expect(page.locator('[data-part="root"]')).toContainText('© 2024 裸页脚');
  });
});

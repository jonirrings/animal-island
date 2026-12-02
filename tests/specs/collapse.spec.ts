import { expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Collapse —— L1 契约（tools/contracts/contracts/collapse.ts）。
 *
 * 重点验证：受控/非受控、data-state、panel 与 content 两层、aria 关联、键盘。
 */

test.describe('Collapse 契约', () => {
  test('默认收起：data-state="closed" 且 aria-expanded="false"', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'collapse' });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-state', 'closed');
    await expect(page.locator('[data-part="header"]')).toHaveAttribute('aria-expanded', 'false');
  });

  test('点击 header 展开：data-state="open"', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'collapse' });

    await page.locator('[data-part="header"]').click();

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-state', 'open');
    await expect(page.locator('[data-part="header"]')).toHaveAttribute('aria-expanded', 'true');
    expect(await page.evaluate(() => (window as unknown as { __expanded?: boolean }).__expanded)).toBe(
      true,
    );
  });

  test('defaultExpanded 决定初值', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'collapse', defaultExpanded: '1' });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-state', 'open');
  });

  test('aria-controls 指向 panel，panel 反向引用 header', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'collapse' });

    const header = page.locator('[data-part="header"]');
    const panel = page.locator('[data-part="panel"]');

    const headerId = await header.getAttribute('id');
    const panelId = await panel.getAttribute('id');

    await expect(header).toHaveAttribute('aria-controls', panelId!);
    await expect(panel).toHaveAttribute('aria-labelledby', headerId!);
    await expect(panel).toHaveAttribute('role', 'region');
  });

  test('panel 与 content 是嵌套两层', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'collapse' });

    const nested = await page
      .locator('[data-part="panel"] [data-part="content"]')
      .count();
    expect(nested).toBe(1);
  });

  test('disabled：不切换且带 data-disabled', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'collapse', disabled: '1' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-disabled', '');

    await page.locator('[data-part="header"]').click({ force: true });
    await expect(root).toHaveAttribute('data-state', 'closed');
  });

  test('键盘：Enter 切换展开态', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'collapse' });

    await page.locator('[data-part="header"]').focus();
    await page.keyboard.press('Enter');

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-state', 'open');
  });

  test('不使用 is-* 或 --expanded 类名表达状态', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'collapse', defaultExpanded: '1' });

    const className = (await page.locator('[data-part="root"]').getAttribute('class')) ?? '';
    expect(className).not.toContain('--expanded');
    expect(className).not.toMatch(/\bis-/);
  });
});

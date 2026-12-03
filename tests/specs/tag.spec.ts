import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Tag —— L0 契约（tools/contracts/contracts/tag.ts）。
 *
 * 类名顺序固定、状态走 data-*、关闭按钮的无障碍名来自 messages。
 */

test.describe('Tag 契约', () => {
  test('根元素类名顺序：块 → size → variant', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tag', size: 'small', variant: 'outlined' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-part', 'root');
    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-tag animal-tag--small animal-tag--outlined',
    );
  });

  test('非 default 颜色追加 --color-<name> 修饰符', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tag', color: 'app-pink' });

    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-tag animal-tag--medium animal-tag--soft animal-tag--color-app-pink',
    );
  });

  test('closable 渲染关闭按钮，无障碍名默认「关闭」', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tag', closable: '1' });

    const close = page.locator('[data-part="close"]');
    await expect(close).toHaveCount(1);
    await expect(close).toHaveAttribute('aria-label', '关闭');
    expect(await classOf(page, '[data-part="close"]')).toBe('animal-tag__close');
  });

  test('非 closable 不渲染关闭按钮', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tag' });

    await expect(page.locator('[data-part="close"]')).toHaveCount(0);
  });

  test('可点击时 role=button、tabindex=0、data-interactive', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tag', clickable: '1' });

    const root = page.getByRole('button');
    await expect(root).toHaveAttribute('tabindex', '0');
    await expect(root).toHaveAttribute('data-interactive', '');
  });

  test('不可点击时没有 role 与 tabindex', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tag' });

    const root = page.locator('[data-part="root"]');
    await expect(root).not.toHaveAttribute('role', 'button');
    await expect(root).not.toHaveAttribute('tabindex', '0');
  });

  test('键盘 Enter 触发点击', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tag', clickable: '1' });

    await page.getByRole('button').focus();
    await page.keyboard.press('Enter');
    const clicked = await page.evaluate(
      () => (window as unknown as { __tagClicked?: number }).__tagClicked ?? 0,
    );
    expect(clicked).toBe(1);
  });

  test('disabled 用 data-disabled 且不触发点击', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tag', clickable: '1', disabled: '1' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-disabled', '');
    expect(await classOf(page, '[data-part="root"]')).not.toContain('animal-tag--disabled');

    await root.click({ force: true });
    const clicked = await page.evaluate(
      () => (window as unknown as { __tagClicked?: number }).__tagClicked ?? 0,
    );
    expect(clicked).toBe(0);
  });

  test('关闭按钮停止冒泡，不触发 root 点击', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tag', closable: '1', clickable: '1' });

    await page.locator('[data-part="close"]').click();
    const state = await page.evaluate(() => ({
      closed: (window as unknown as { __tagClosed?: number }).__tagClosed ?? 0,
      clicked: (window as unknown as { __tagClicked?: number }).__tagClicked ?? 0,
    }));
    expect(state.closed).toBe(1);
    expect(state.clicked).toBe(0);
  });
});

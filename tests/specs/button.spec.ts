import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Button —— L0 契约（tools/contracts/contracts/button.ts）。
 *
 * 同一份断言跑四个框架，任何一版少一个修饰符都会红（§8.3）。
 * 类名断言写全量字符串且顺序固定，防止某一框架悄悄改动顺序。
 */

test.describe('Button 契约', () => {
  test('根元素带块类名与 data-part="root"', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'button' });

    const button = page.getByRole('button');
    await expect(button).toHaveAttribute('data-part', 'root');
    await expect(button).toBeVisible();
  });

  test('默认类名顺序固定：块 → type → size', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'button', type: 'primary', size: 'middle' });

    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-btn animal-btn--primary animal-btn--middle',
    );
  });

  test('修饰符顺序：type → size → danger → ghost → block', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, {
      c: 'button',
      type: 'primary',
      size: 'small',
      danger: '1',
      ghost: '1',
      block: '1',
    });

    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-btn animal-btn--primary animal-btn--small animal-btn--danger animal-btn--ghost animal-btn--block',
    );
  });

  test('size 用 small / middle / large，不是 sm / md / lg', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'button', size: 'large' });

    const className = await classOf(page, '[data-part="root"]');
    expect(className).toContain('animal-btn--large');
    expect(className).not.toContain('animal-btn--lg');
  });

  test('loading 用 data-loading 表达，且不产生 --loading 类名', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'button', loading: '1' });

    const button = page.locator('[data-part="root"]');
    await expect(button).toHaveAttribute('data-loading', '');
    expect(await classOf(page, '[data-part="root"]')).not.toContain('animal-btn--loading');
  });

  test('disabled 同时有原生属性与 data-disabled', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'button', disabled: '1' });

    const button = page.getByRole('button');
    await expect(button).toBeDisabled();
    await expect(button).toHaveAttribute('data-disabled', '');
  });

  test('children 包在 animal-btn__label 里', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'button', label: '__label__' });

    await expect(page.locator('[data-part="label"]')).toHaveText('__label__');
    expect(await classOf(page, '[data-part="label"]')).toContain('animal-btn__label');
  });

  test('点击可被使用方接收', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'button' });

    await page.getByRole('button').click();
    const clicked = await page.evaluate(
      () => (window as unknown as { __clicked?: number }).__clicked ?? 0,
    );
    expect(clicked).toBe(1);
  });

  test('键盘：Enter 激活按钮', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'button' });

    await page.getByRole('button').focus();
    await page.keyboard.press('Enter');

    const clicked = await page.evaluate(
      () => (window as unknown as { __clicked?: number }).__clicked ?? 0,
    );
    expect(clicked).toBe(1);
  });

  test('不引样式时裸 DOM 仍可读（无样式可用性）', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    // nostyles=1 让 fixture 不引入样式包，真实模拟「使用方没装样式」（§8.4 第 5 条）。
    await openFixture(page, fw, { c: 'button', label: '裸按钮', nostyles: '1' });

    // 结构断言不依赖任何 CSS：按钮可见、文本可读、角色正确。
    await expect(page.getByRole('button')).toBeVisible();
    await expect(page.getByRole('button')).toContainText('裸按钮');
    await expect(page.getByRole('button')).toHaveAttribute('data-part', 'root');
  });
});

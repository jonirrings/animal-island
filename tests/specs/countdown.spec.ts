import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Countdown —— L1 契约（tools/contracts/contracts/countdown.ts）。
 *
 * 硬约束：root 是 `role="timer"`；数字组对辅助技术隐藏、读屏文本单独播报；
 * 首帧是等宽占位串（服务端与客户端一致），挂载后才出现数字条。
 */

const READ_REMAINING = () =>
  (window as unknown as { __countdownRemaining?: number }).__countdownRemaining;

test.describe('Countdown 契约', () => {
  test('root 是 timer，带尺寸与外观修饰符', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'countdown', size: 'small', variant: 'island' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('role', 'timer');
    await expect(root).toHaveAttribute('aria-live', 'off');
    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-countdown animal-countdown--small animal-countdown--island',
    );
  });

  test('默认格式渲染 3 个单元、6 个数字位、120 个数字面', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'countdown', remaining: '3661000' });

    await expect(page.locator('[data-part="unit"]')).toHaveCount(3);
    await expect(page.locator('[data-part="digitCell"]')).toHaveCount(6);
    await expect(page.locator('[data-part="digitFace"]')).toHaveCount(120);
    await expect(page.locator('[data-part="colon"]')).toHaveCount(2);
  });

  test('数字组 aria-hidden，读屏文本是完整格式化串', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'countdown', remaining: '3661000' });

    await expect(page.locator('[data-part="group"]')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('[data-part="srOnly"]')).toHaveText('01:01:01');
  });

  test('format 支持 DD 与自定义字面量', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'countdown', remaining: `${(86_400 + 3_600) * 1_000}`, format: 'DD 天 HH 小时' });

    await expect(page.locator('[data-part="digitCell"]')).toHaveCount(4);
    await expect(page.locator('[data-part="srOnly"]')).toHaveText('01 天 01 小时');
  });

  test('prefix 在数字组之前', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'countdown', remaining: '60000', prefix: '距离结束' });

    const order = await page
      .locator('[data-part="root"]')
      .evaluate((root) => [...root.children].map((child) => child.getAttribute('data-part')));
    expect(order[0]).toBe('prefix');
    expect(order[1]).toBe('group');
    await expect(page.locator('[data-part="prefix"]')).toHaveText('距离结束');
  });

  test('bordered 走 data-bordered', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'countdown', bordered: '1' });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-bordered', '');
  });

  test('剩余 5 秒且开启提醒时进入 data-reminding，命中 10 秒档的红色', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'countdown', remaining: '5000', reminder: '1' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-reminding', '');
    const color = await root.evaluate((node) =>
      (node as HTMLElement).style.getPropertyValue('--animal-countdown-reminder-color'),
    );
    expect(color).toBe('var(--animal-error-color, #e05a5a)');
  });

  test('剩余时间充裕时不进入提醒态', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'countdown', remaining: '3600000', reminder: '1' });

    await expect(page.locator('[data-part="root"]')).not.toHaveAttribute('data-reminding', '');
  });

  test('shake 在阈值内带 data-shaking', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);

    await openFixture(page, fw, { c: 'countdown', remaining: '60000', shake: '1' });
    await expect(page.locator('[data-part="root"]')).not.toHaveAttribute('data-shaking', '');

    await openFixture(page, fw, { c: 'countdown', remaining: '5000', shake: '1' });
    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-shaking', '');
  });

  test('onChange 收到剩余毫秒，随时间递减', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'countdown', remaining: '600000' });

    const first = await page.evaluate(READ_REMAINING);
    expect(typeof first).toBe('number');
    expect(first!).toBeGreaterThan(595_000);

    await page.waitForTimeout(600);
    const second = await page.evaluate(READ_REMAINING);
    expect(second!).toBeLessThan(first!);
  });
});

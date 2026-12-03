import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * CountUp —— L1 契约（tools/contracts/contracts/count-up.ts）。
 *
 * 硬约束：root 是 `role="status"`；数字块对辅助技术隐藏、最终值单独播报；
 * 数字格式化（小数位 / 千分位）四框架必须逐字一致。
 */

const READ_VALUE = () => (window as unknown as { __countupValue?: number }).__countupValue;

test.describe('CountUp 契约', () => {
  test('root 是 status，带尺寸与外观修饰符', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'count-up', size: 'large', variant: 'island' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('role', 'status');
    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-count-up animal-count-up--large animal-count-up--island',
    );
  });

  test('duration=0 时直接到位', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'count-up', end: '1234', duration: '0' });

    await expect(page.locator('[data-part="number"]')).toHaveText('1234');
  });

  test('unpaused=false 时停在起始值', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'count-up', start: '7', end: '100', duration: '0', paused: '1' });

    await expect(page.locator('[data-part="number"]')).toHaveText('7');
  });

  test('千分位与小数位按 props 格式化', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, {
      c: 'count-up',
      end: '1234.5',
      duration: '0',
      decimalPlaces: '1',
      thousandsSeparator: ',',
    });

    await expect(page.locator('[data-part="number"]')).toHaveText('1,234.5');
  });

  test('缺省小数位取起止值中较大的那个', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'count-up', start: '0.25', end: '10', duration: '0' });

    await expect(page.locator('[data-part="number"]')).toHaveText('10.00');
  });

  test('prefix / suffix 是数字两侧的 affix', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'count-up', end: '9', duration: '0', prefix: '¥', suffix: '分' });

    const parts = await page
      .locator('[data-part="plate"]')
      .evaluate((plate) => [...plate.children].map((child) => child.getAttribute('data-part')));
    expect(parts).toEqual(['affix', 'number', 'affix']);

    const affixes = await page.locator('[data-part="affix"]').allTextContents();
    expect(affixes).toEqual(['¥', '分']);
  });

  test('数字块 aria-hidden，最终值写在读屏文本里', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'count-up', end: '1000', duration: '0' });

    await expect(page.locator('[data-part="plate"]')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('[data-part="srOnly"]')).toHaveText('1000');
  });

  test('celebrate 渲染两圈光环、四枚星芒与贴纸', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, {
      c: 'count-up',
      end: '100',
      duration: '0',
      celebrate: '1',
      celebrateText: '新纪录',
    });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-celebrating', '');
    await expect(page.locator('[data-part="ring"]')).toHaveCount(2);
    await expect(page.locator('[data-part="sparkle"]')).toHaveCount(4);
    await expect(page.locator('[data-part="badge"]')).toHaveText('新纪录');
  });

  test('未 celebrate 时不渲染动效层', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'count-up', end: '100', duration: '0' });

    await expect(page.locator('[data-part="effects"]')).toHaveCount(0);
  });

  test('bordered 走 data-bordered', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'count-up', end: '1', bordered: '1' });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-bordered', '');
  });

  test('计数过程中 onUpdate 持续收到展示值，结束时到达目标值', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    // duration 必须大于 0：`duration=0` 是「直接到位」，实现里不走逐帧循环，
    // 因此不会触发 onUpdate（四个框架一致，上游也是如此）。
    await openFixture(page, fw, { c: 'count-up', end: '500', duration: '0.8' });

    await expect.poll(() => page.evaluate(READ_VALUE), { timeout: 3_000 }).toBe(500);
  });
});

import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Badge —— L0 契约（tools/contracts/contracts/badge.ts）。
 *
 * 同一份断言跑四个框架（§8.3）：类名写全量且顺序固定，
 * 布尔状态用 data-* 而非类名。
 */

test.describe('Badge 契约', () => {
  test('根元素带块类名与 data-part="root"', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'badge' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveClass(/animal-badge/);
    await expect(root).toBeVisible();
  });

  test('indicator 类名顺序固定：块 → size → circle → color', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'badge', count: '5', size: 'medium', color: 'app-red' });

    expect(await classOf(page, '[data-part="indicator"]')).toBe(
      'animal-badge__indicator animal-badge--medium animal-badge--circle animal-badge--color-app-red',
    );
  });

  test('数字封顶：100 显示为 99+，且不再判为正圆', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'badge', count: '100' });

    const indicator = page.locator('[data-part="indicator"]');
    await expect(indicator).toHaveText('99+');
    expect(await classOf(page, '[data-part="indicator"]')).not.toContain('animal-badge--circle');
  });

  test('overflowCount 可调', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'badge', count: '10', overflowCount: '9' });

    await expect(page.locator('[data-part="indicator"]')).toHaveText('9+');
  });

  test('dot 用 data-dot 表达，且不产生 --dot 类名', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'badge', count: '5', dot: '1' });

    const indicator = page.locator('[data-part="indicator"]');
    await expect(indicator).toHaveAttribute('data-dot', '');
    expect(await classOf(page, '[data-part="indicator"]')).not.toContain('animal-badge--dot');
    await expect(indicator).toHaveText('');
  });

  test('独立使用时 data-standalone，角标落回文档流', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'badge', standalone: '1' });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-standalone', '');
    const position = await page
      .locator('[data-part="indicator"]')
      .evaluate((el) => getComputedStyle(el).position);
    expect(position).toBe('static');
  });

  test('有 children 时不输出 data-standalone，角标相对元素定位', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'badge', label: '消息' });

    await expect(page.locator('[data-part="root"]')).not.toHaveAttribute('data-standalone', '');
    const position = await page
      .locator('[data-part="indicator"]')
      .evaluate((el) => getComputedStyle(el).position);
    expect(position).toBe('absolute');
  });

  test('count 为 0 默认隐藏，showZero 时显示', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'badge', count: '0' });
    await expect(page.locator('[data-part="indicator"]')).toHaveCount(0);

    await openFixture(page, fw, { c: 'badge', count: '0', showZero: '1' });
    await expect(page.locator('[data-part="indicator"]')).toHaveText('0');
  });

  test('空内容不渲染 indicator', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'badge', count: '' });

    await expect(page.locator('[data-part="indicator"]')).toHaveCount(0);
  });

  test('title 用未封顶的真实数值', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'badge', count: '100' });

    const indicator = page.locator('[data-part="indicator"]');
    await expect(indicator).toHaveAttribute('title', '100');
    await expect(indicator).toHaveText('99+');
  });

  test('不引样式时裸 DOM 仍可读（无样式可用性）', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'badge', label: '消息', nostyles: '1' });

    await expect(page.locator('[data-part="root"]')).toContainText('消息');
    await expect(page.locator('[data-part="indicator"]')).toHaveText('5');
    await expect(page.locator('[data-part="indicator"]')).toHaveAttribute('data-part', 'indicator');
  });
});

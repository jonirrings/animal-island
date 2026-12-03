import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Divider —— L0 契约（tools/contracts/contracts/divider.ts）。
 *
 * 类型是修饰符；icon 模式是结构差，用 data-icon 表达并重复 iconCycle 铺满整行。
 */

test.describe('Divider 契约', () => {
  test('根元素带块类名、类型修饰符与 data-part', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'divider', type: 'thin' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-part', 'root');
    expect(await classOf(page, '[data-part="root"]')).toBe('animal-divider animal-divider--thin');
  });

  test('默认类型是 dashed-brown', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'divider' });

    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-divider animal-divider--dashed-brown',
    );
  });

  test('icon 模式：data-icon、多组 iconCycle 与连接线', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    // 容器 200px，图标 24 + 间距 8 => 每周期 32px，应铺 6 组
    await openFixture(page, fw, { c: 'divider', icon: '1', width: '200px' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-icon', '');
    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-divider animal-divider--icon',
    );
    await expect(page.locator('[data-part="iconCycle"]')).toHaveCount(6);
    // 最后一组不带连接线：6 组 => 5 条
    await expect(page.locator('[data-part="iconLine"]')).toHaveCount(5);
  });

  test('icon 模式优先于 type', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'divider', icon: '1', type: 'thin' });

    expect(await classOf(page, '[data-part="root"]')).not.toContain('animal-divider--thin');
  });

  test('iconSize / iconGap 决定循环宽度', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    // 200px / (24 + 16) = 5 组
    await openFixture(page, fw, { c: 'divider', icon: '1', iconGap: '16', width: '200px' });

    await expect(page.locator('[data-part="iconCycle"]')).toHaveCount(5);
  });

  test('ocean-wave 渲染装饰波层，且 aria-hidden', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'divider', type: 'ocean-wave' });

    const wave = page.locator('[data-part="wave"]');
    await expect(wave).toHaveCount(1);
    await expect(wave).toHaveAttribute('aria-hidden', 'true');
    expect(await classOf(page, '[data-part="wave"]')).toBe('animal-divider__wave');
  });

  test('非 ocean-wave 类型不渲染波层', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'divider', type: 'squiggle' });

    await expect(page.locator('[data-part="wave"]')).toHaveCount(0);
  });

  test('不引样式时裸 DOM 仍可读（结构正确）', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'divider', icon: '1', nostyles: '1' });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-icon', '');
    await expect(page.locator('[data-part="iconCycle"]').first()).toBeVisible();
  });
});

import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

// Svelte / Solid 的 fixture 首次访问要现场编译，冷启动可能超过默认 30s 导航超时。
test.beforeEach(async ({ page }) => {
  page.setDefaultNavigationTimeout(90_000);
});

/**
 * Tabs —— L1 契约（tools/contracts/contracts/tabs.ts）。
 *
 * 激活态只用 aria-selected；roving tabindex 与方向键是必须逐字一致的行为。
 */
test.describe('Tabs 契约', () => {
  test('根元素类名与 data-shadow', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tabs' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-part', 'root');
    expect(await classOf(page, '[data-part="root"]')).toBe('animal-tabs');
    await expect(root).toHaveAttribute('data-shadow', '');
  });

  test('shadow=false 时不输出 data-shadow', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tabs', noShadow: '1' });

    await expect(page.locator('[data-part="root"]')).not.toHaveAttribute('data-shadow', '');
  });

  test('默认激活第一项，只渲染它的面板内容', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tabs' });

    await expect(page.getByRole('tab').first()).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toHaveText('面板1');
  });

  test('roving tabindex：只有激活项在 Tab 序列里', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tabs' });

    const values = await page
      .getByRole('tab')
      .evaluateAll((elements) => elements.map((el) => el.getAttribute('tabindex')));
    expect(values).toEqual(['0', '-1', '-1']);
  });

  test('aria-controls 与 panel 的 aria-labelledby 双向关联', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tabs' });

    const tabId = await page.getByRole('tab').first().getAttribute('id');
    const panelId = await page.getByRole('tabpanel').getAttribute('id');

    expect(tabId).toBeTruthy();
    expect(panelId).toBeTruthy();
    await expect(page.getByRole('tab').first()).toHaveAttribute('aria-controls', panelId!);
    await expect(page.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', tabId!);
  });

  test('点击切换激活项并回调 onChange', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tabs' });

    await page.getByRole('tab').nth(1).click();
    await expect(page.getByRole('tab').nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toHaveText('面板2');
    const reported = await page.evaluate(
      () => (window as unknown as { __tabKey?: string }).__tabKey,
    );
    expect(reported).toBe('two');
  });

  test('键盘 ArrowRight 移动并激活', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tabs' });

    await page.getByRole('tab').first().focus();
    await page.keyboard.press('ArrowRight');

    await expect(page.getByRole('tab').nth(1)).toHaveAttribute('aria-selected', 'true');
    const focused = await page.evaluate(() => document.activeElement?.getAttribute('data-part'));
    expect(focused).toBe('tab');
  });

  test('键盘 End 跳到最后一个标签', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tabs' });

    await page.getByRole('tab').first().focus();
    await page.keyboard.press('End');

    await expect(page.getByRole('tab').nth(2)).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toHaveText('面板3');
  });

  test('tablist 带 aria-label', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tabs', ariaLabel: '__tabs__' });

    await expect(page.getByRole('tablist')).toHaveAttribute('aria-label', '__tabs__');
  });

  test('不引样式时裸 DOM 仍可读', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tabs', nostyles: '1' });

    // tab 内还有装饰用的 icon（●/○），文本断言落在 label part 上
    await expect(page.locator('[data-part="tabLabel"]').first()).toHaveText('标签1');
    await expect(page.locator('[data-part="panelInner"]')).toHaveText('面板1');
  });
});

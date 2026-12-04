import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Calendar —— L1 契约（tools/contracts/contracts/calendar.ts）。
 *
 * 月网格与事项布局都在 core；这里断言它们到达 DOM 的结果。
 * fixture 固定 defaultPanelValue=2026-06-01、defaultValue=2026-06-15，
 * 因此网格起点是 5-31，6-03 落在第 4 格（下标 3）。
 */
const cells = '[data-part="cell"]';
const events = '[data-part="event"]';
const weeks = '[data-part="week"]';

test.describe('Calendar 契约', () => {
  test('root 是 grid，带无障碍名；6 周 × 7 列', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar' });

    const root = page.locator('[data-part="root"]');
    expect(await classOf(page, '[data-part="root"]')).toBe('animal-calendar');
    await expect(root).toHaveAttribute('role', 'grid');
    await expect(root).toHaveAttribute('aria-label', '日历');

    await expect(page.locator(weeks)).toHaveCount(6);
    await expect(page.locator('[data-part="weekCell"]')).toHaveCount(7);
    await expect(page.locator(cells)).toHaveCount(42);
  });

  test('每格是 gridcell，首格是网格起点并标 data-outside', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar' });

    await expect(page.locator(cells).nth(0)).toHaveAttribute('role', 'gridcell');
    await expect(page.locator(cells).nth(0)).toHaveAttribute('aria-label', '2026-05-31');
    await expect(page.locator(cells).nth(0)).toHaveAttribute('data-outside', '');
    await expect(page.locator(cells).nth(1)).toHaveAttribute('aria-label', '2026-06-01');
  });

  test('选中日期带 data-selected，且只有一格进入 Tab 序列', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar', value: '2026-06-15' });

    await expect(page.locator('[data-part="cell"][data-selected]')).toHaveCount(1);
    await expect(page.locator('[data-part="cell"][data-selected]')).toHaveAttribute(
      'aria-label',
      '2026-06-15',
    );
    await expect(page.locator('[data-part="cell"][tabindex="0"]')).toHaveCount(1);
  });

  test('点选日期触发 onChange', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar', value: '2026-06-15' });

    await page.locator('[data-part="cell"][aria-label="2026-06-22"]').click();
    expect(
      await page.evaluate(() => (window as unknown as { __calendarValue?: string }).__calendarValue),
    ).toBe('2026-06-22');
  });

  test('翻月更新标题并回调 onPanelChange', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar' });

    await expect(page.locator('[data-part="title"]')).toHaveText('2026年6月');
    await page.locator('[data-part="next"]').click();

    await expect(page.locator('[data-part="title"]')).toHaveText('2026年7月');
    expect(
      await page.evaluate(() => (window as unknown as { __panelMonth?: string }).__panelMonth),
    ).toBe('2026-07');
    await expect(page.locator(cells).nth(0)).toHaveAttribute('aria-label', '2026-06-28');
  });

  test('单日事项落在对应格子的第一行', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar', events: '1' });

    await expect(page.locator(events).nth(0)).toHaveAttribute('data-part', 'event');
    await expect(page.locator(events).nth(0).locator('[data-part="eventTitle"]')).toHaveText('早市');
    // 早市在 6-03：列 3，第一行。
    await expect(page.locator(events).nth(0)).toHaveAttribute(
      'style',
      /--calendar-column: 3/,
    );
    await expect(page.locator(events).nth(0)).toHaveAttribute('style', /--calendar-row: 0/);
  });

  test('跨天事项按周切段，只有首段带时间', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar', events: '1' });

    const sailing = page
      .locator(events)
      .filter({ has: page.locator('[data-part="eventTitle"]', { hasText: '出海' }) });
    await expect(sailing).toHaveCount(1);
    await expect(sailing).toHaveAttribute('style', /--calendar-span: 3/);
    await expect(sailing).toHaveAttribute('style', /--calendar-row: 1/);
    // 6-03 是周三，起点列 3。
    await expect(sailing).toHaveAttribute('style', /--calendar-column: 3/);
  });

  test('同一天超过两行的事项折叠为 +N', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar', events: '1' });

    const overflow = page.locator('[data-part="overflow"]');
    await expect(overflow).toHaveCount(1);
    await expect(overflow).toHaveText('+2');
    await expect(overflow).toHaveAttribute('aria-label', '还有 2 条');
    // 溢出标签挂在 6-03 那一列。
    await expect(overflow).toHaveAttribute('style', /--calendar-column: 3/);
  });

  test('showEventTime=false 不渲染时间', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar', events: '1', noEventTime: '1' });

    await expect(page.locator('[data-part="eventTime"]')).toHaveCount(0);
    await expect(page.locator(events)).toHaveCount(2);
  });

  test('不带 events 时没有事项层内容', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar' });

    await expect(page.locator(events)).toHaveCount(0);
    await expect(page.locator('[data-part="overflow"]')).toHaveCount(0);
  });

  test('拖拽跨日期创建事项，参数已归一化', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar', draggable: '1' });

    const start = page.locator('[data-part="cell"][aria-label="2026-06-10"]');
    const end = page.locator('[data-part="cell"][aria-label="2026-06-14"]');

    await start.hover();
    await page.mouse.down();
    await end.hover();
    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-dragging', '');
    await page.mouse.up();

    expect(
      await page.evaluate(
        () => (window as unknown as { __eventRange?: [string, string] }).__eventRange,
      ),
    ).toEqual(['2026-06-10', '2026-06-14']);
    await expect(page.locator('[data-part="root"]')).not.toHaveAttribute('data-dragging', '');
  });

  test('键盘：方向键移动光标，PageDown 翻月', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar', value: '2026-06-15' });

    await page.locator('[data-part="cell"][tabindex="0"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-part="cell"][data-active]')).toHaveAttribute(
      'aria-label',
      '2026-06-16',
    );

    await page.keyboard.press('PageDown');
    await expect(page.locator('[data-part="title"]')).toHaveText('2026年7月');
  });

  /**
   * 翻月会重建整张网格，旧格子被卸载 —— 若组件不把 DOM 焦点搬到新的 active
   * 格子，焦点会落回 body，第二次 PageDown 就变成页面滚动而不是翻月。
   */
  test('键盘：连续 PageDown 焦点留在网格内', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar', value: '2026-06-15' });

    await page.locator('[data-part="cell"][tabindex="0"]').focus();

    await page.keyboard.press('PageDown');
    await expect(page.locator('[data-part="title"]')).toHaveText('2026年7月');
    await expect(page.locator('[data-part="cell"][data-active]')).toHaveAttribute(
      'aria-label',
      '2026-07-15',
    );
    expect(await page.evaluate(() => document.activeElement?.getAttribute('data-part'))).toBe(
      'cell',
    );

    await page.keyboard.press('PageDown');
    await expect(page.locator('[data-part="title"]')).toHaveText('2026年8月');
    await expect(page.locator('[data-part="cell"][data-active]')).toHaveAttribute(
      'aria-label',
      '2026-08-15',
    );
    expect(await page.evaluate(() => document.activeElement?.getAttribute('data-part'))).toBe(
      'cell',
    );

    await page.keyboard.press('PageUp');
    await page.keyboard.press('PageUp');
    await expect(page.locator('[data-part="title"]')).toHaveText('2026年6月');
    expect(await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))).toBe(
      '2026-06-15',
    );
  });

  test('不引样式时裸 DOM 仍可读（无样式可用性）', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar', nostyles: '1' });

    await expect(page.locator(cells)).toHaveCount(42);
    await expect(page.locator('[data-part="title"]')).toHaveText('2026年6月');
  });
});

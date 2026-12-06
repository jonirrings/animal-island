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

/** 日格子的选择器：无障碍名是「2026年6月22日」这种含可见数字的自然语言日期。 */
const dayCell = (iso: string): string => {
  const [year, month, day] = iso.split('-').map(Number);
  return `[data-part="cell"][aria-label="${year}年${month}月${day}日"]`;
};

test.describe('Calendar 契约', () => {
  test('root 是 group，grid 在日期容器上；6 周 × 7 列', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar' });

    const root = page.locator('[data-part="root"]');
    expect(await classOf(page, '[data-part="root"]')).toBe('animal-calendar');
    // root 里还有 header / weekRow，不能是 grid（grid 的直接子元素只允许 row）。
    // 真正的 grid 是日期容器，week 是 row —— 缺 row 时 axe 报
    // aria-required-parent（critical），见 a11y.spec.ts。
    await expect(root).toHaveAttribute('role', 'group');
    await expect(root).toHaveAttribute('aria-label', '日历');
    await expect(page.locator('[data-part="grid"]')).toHaveAttribute('role', 'grid');
    await expect(page.locator(weeks).first()).toHaveAttribute('role', 'row');

    await expect(page.locator(weeks)).toHaveCount(6);
    await expect(page.locator('[data-part="weekCell"]')).toHaveCount(7);
    await expect(page.locator(cells)).toHaveCount(42);
  });

  test('每格是 gridcell，首格是网格起点并标 data-outside', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar' });

    await expect(page.locator(cells).nth(0)).toHaveAttribute('role', 'gridcell');
    // 无障碍名必须含可见数字（「31」/「1」），不能是 YYYY-MM-DD：
    // 语音控制用户念的是格子上的数字（axe: label-content-name-mismatch）。
    await expect(page.locator(cells).nth(0)).toHaveAttribute('aria-label', '2026年5月31日');
    await expect(page.locator(cells).nth(0)).toHaveAttribute('data-outside', '');
    await expect(page.locator(cells).nth(1)).toHaveAttribute('aria-label', '2026年6月1日');
  });

  test('选中日期带 data-selected，且只有一格进入 Tab 序列', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar', value: '2026-06-15' });

    await expect(page.locator('[data-part="cell"][data-selected]')).toHaveCount(1);
    await expect(page.locator('[data-part="cell"][data-selected]')).toHaveAttribute(
      'aria-label',
      '2026年6月15日',
    );
    await expect(page.locator('[data-part="cell"][tabindex="0"]')).toHaveCount(1);
  });

  test('选中的格子是圆角方块，底色用 accent 的浅色', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar', value: '2026-06-15' });

    // 直角背景一眼就能看出与原版不符，而选中态的 DOM 形状是对的，只能断言样式。
    const cell = page.locator('[data-part="cell"][data-selected]');
    await expect(cell).toHaveCSS('border-top-left-radius', '12px');
    await expect(cell).toHaveCSS('background-color', 'rgb(230, 249, 246)');
  });

  test('点选日期触发 onChange', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar', value: '2026-06-15' });

    await page.locator(dayCell('2026-06-22')).click();
    expect(
      await page.evaluate(() => (window as unknown as { __calendarValue?: string }).__calendarValue),
    ).toBe('2026-06-22');
  });

  test('头部三段式：两侧是导航按钮，年月居中', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar' });

    const header = page.locator('[data-part="header"]');
    await expect(header.locator('[data-part="nav"]')).toHaveCount(2);

    // 左侧：上一年、上个月；右侧：今天、下个月、下一年。
    await expect(header.locator('[data-part="nav"]').first().locator('button')).toHaveCount(2);
    await expect(header.locator('[data-part="nav"]').last().locator('button')).toHaveCount(3);
    await expect(page.locator('[data-part="prevYear"]')).toHaveAttribute('aria-label', '上一年');
    await expect(page.locator('[data-part="nextYear"]')).toHaveAttribute('aria-label', '下一年');
    await expect(page.locator('[data-part="today"]')).toHaveText('今天');

    // 标题夹在两个 nav 之间，且水平居中。
    const order = await header.evaluate((el) => [...el.children].map((c) => c.getAttribute('data-part')));
    expect(order).toEqual(['nav', 'title', 'nav']);
  });

  test('点选非本月的补位格时，面板跟随到该月', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, {
      c: 'calendar',
      defaultPanelValue: '2026-06-01',
      defaultValue: '2026-06-15',
    });

    await expect(page.locator('[data-part="title"]')).toHaveText('2026年6月');

    // 6 月网格的末尾几格是 7 月的补位格，带 data-outside。
    const outside = page.locator('[data-part="cell"][data-outside]').last();
    const label = await outside.getAttribute('aria-label');
    // 无障碍名是「2026年7月11日」，值本身仍是 ISO —— 反解回来再比较。
    const picked = /^(\d{4})年(\d{1,2})月(\d{1,2})日$/.exec(label!);
    if (!picked) throw new Error(`意外的 aria-label: ${label}`);
    const pickedIso = `${picked[1]}-${String(picked[2]).padStart(2, '0')}-${String(picked[3]).padStart(2, '0')}`;
    await outside.click();

    // 面板翻到该日期所在月份，值、选中态、onPanelChange 三者都要跟上。
    await expect(page.locator('[data-part="title"]')).toHaveText('2026年7月');
    await expect(page.locator('[data-part="cell"][data-selected]')).toHaveAttribute(
      'aria-label',
      label!,
    );
    expect(
      await page.evaluate(() => (window as unknown as { __calendarValue?: string }).__calendarValue),
    ).toBe(pickedIso);
    expect(
      await page.evaluate(() => (window as unknown as { __panelMonth?: string }).__panelMonth),
    ).toBe(pickedIso.slice(0, 7));
  });

  test('点选本月日期不翻月', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, {
      c: 'calendar',
      defaultPanelValue: '2026-06-01',
      defaultValue: '2026-06-15',
    });

    await page.locator(dayCell('2026-06-22')).click();
    await expect(page.locator('[data-part="title"]')).toHaveText('2026年6月');
  });

  test('拖拽创建事项不翻月，即使跨到补位格', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, {
      c: 'calendar',
      defaultPanelValue: '2026-06-01',
      defaultValue: '2026-06-15',
      draggable: '1',
    });

    const start = page.locator(dayCell('2026-06-30'));
    const end = page.locator(dayCell('2026-07-02'));
    await start.scrollIntoViewIfNeeded();
    const a = (await start.boundingBox())!;
    const c = (await end.boundingBox())!;
    await page.mouse.move(a.x + a.width / 2, a.y + 30);
    await page.mouse.down();
    await page.mouse.move(a.x + a.width, a.y + 30, { steps: 5 });
    await page.mouse.move(c.x + c.width / 2, c.y + 30, { steps: 8 });
    await page.mouse.up();

    // 拖拽只创建事项（母版同样如此），不应顺带选中或翻月。
    expect(
      await page.evaluate(() => (window as unknown as { __eventRange?: string[] }).__eventRange),
    ).toEqual(['2026-06-30', '2026-07-02']);
    await expect(page.locator('[data-part="title"]')).toHaveText('2026年6月');
    expect(
      await page.evaluate(() => (window as unknown as { __calendarValue?: string }).__calendarValue),
    ).toBeUndefined();
  });

  test('上一年 / 下一年按 12 个月翻页', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar' });

    await page.locator('[data-part="nextYear"]').click();
    await expect(page.locator('[data-part="title"]')).toHaveText('2027年6月');
    await page.locator('[data-part="prevYear"]').click();
    await page.locator('[data-part="prevYear"]').click();
    await expect(page.locator('[data-part="title"]')).toHaveText('2025年6月');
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
    await expect(page.locator(cells).nth(0)).toHaveAttribute('aria-label', '2026年6月28日');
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

  test('事项条有描边，配色三元组与母版一致', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar', events: '1' });

    const teal = page
      .locator(events)
      .filter({ has: page.locator('[data-part="eventTitle"]', { hasText: '早市' }) });
    // 底 / 边 / 字 三项都来自母版的 teal 变体（该组在母版里是橙系）。
    await expect(teal).toHaveCSS('background-color', 'rgb(255, 228, 204)');
    await expect(teal).toHaveCSS('border-top-width', '1px');
    await expect(teal).toHaveCSS('border-top-color', 'rgba(244, 150, 40, 0.5)');
    await expect(teal).toHaveCSS('color', 'rgb(176, 74, 31)');

    // 没传 color 的事项不挂变体类，走 accent 淡青绿基础样式。
    const plain = page
      .locator(events)
      .filter({ has: page.locator('[data-part="eventTitle"]', { hasText: '浇花' }) });
    await expect(plain).toHaveCount(1);
    await expect(plain).toHaveCSS('background-color', 'rgba(25, 200, 185, 0.14)');
    await expect(plain).toHaveCSS('border-top-width', '1px');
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

    // 位置与配色：母版把「还有 N 条」放在日期数字下方的独立一条带上，
    // 而不是事项区末尾的小字 —— 后者会挤到格子底部、贴着左边。
    await expect(overflow).toHaveCSS('background-color', 'rgba(25, 200, 185, 0.14)');
    await expect(overflow).toHaveCSS('border-top-left-radius', '8px');
    await expect(overflow).toHaveCSS('text-align', 'center');

    // 它必须整体位于该周第一个事项条之上。
    const geometry = await page.evaluate(() => {
      const more = document.querySelector('[data-part="overflow"]')!;
      const week = more.closest('[data-part="week"]')!;
      const weekTop = week.getBoundingClientRect().top;
      const firstBar = week.querySelector('[data-part="event"]')!;
      return {
        moreTop: more.getBoundingClientRect().top - weekTop,
        moreBottom: more.getBoundingClientRect().bottom - weekTop,
        barTop: firstBar.getBoundingClientRect().top - weekTop,
        width: more.getBoundingClientRect().width,
        cellWidth: week.querySelector('[data-part="cell"]')!.getBoundingClientRect().width,
      };
    });
    expect(geometry.moreBottom).toBeLessThanOrEqual(geometry.barTop);
    // 横跨整个格子，而不是只有文字宽。
    expect(geometry.width).toBeGreaterThan(geometry.cellWidth * 0.9);
  });

  test('showEventTime=false 不渲染时间', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar', events: '1', noEventTime: '1' });

    await expect(page.locator('[data-part="eventTime"]')).toHaveCount(0);
    // 6-03 显示两条、6-16 一条；6-03 的另外两条被折进 +N。
    await expect(page.locator(events)).toHaveCount(3);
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

    const start = page.locator(dayCell('2026-06-10'));
    const end = page.locator(dayCell('2026-06-14'));

    await start.hover();
    await page.mouse.down();
    await end.hover();
    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-dragging', '');

    // 拖动过程中有预览条，位置与松手后的结果一致；它不参与 events 计数。
    // 6-10（周三）到 6-14（周日）跨周，因此切成两段：4 列 + 1 列。
    const preview = page.locator('[data-part="event"][data-preview]');
    await expect(preview).toHaveCount(2);
    await expect(preview.nth(0)).toHaveAttribute('style', /--calendar-span: 4/);
    await expect(preview.nth(1)).toHaveAttribute('style', /--calendar-span: 1/);
    // 预览条上没有标题与时间。
    await expect(preview.locator('[data-part="eventTitle"]')).toHaveCount(0);
    await expect(preview.locator('[data-part="eventTime"]')).toHaveCount(0);

    await page.mouse.up();
    await expect(page.locator('[data-part="event"][data-preview]')).toHaveCount(0);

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
      '2026年6月16日',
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
      '2026年7月15日',
    );
    expect(await page.evaluate(() => document.activeElement?.getAttribute('data-part'))).toBe(
      'cell',
    );

    await page.keyboard.press('PageDown');
    await expect(page.locator('[data-part="title"]')).toHaveText('2026年8月');
    await expect(page.locator('[data-part="cell"][data-active]')).toHaveAttribute(
      'aria-label',
      '2026年8月15日',
    );
    expect(await page.evaluate(() => document.activeElement?.getAttribute('data-part'))).toBe(
      'cell',
    );

    await page.keyboard.press('PageUp');
    await page.keyboard.press('PageUp');
    await expect(page.locator('[data-part="title"]')).toHaveText('2026年6月');
    expect(await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))).toBe(
      '2026年6月15日',
    );
  });

  test('不引样式时裸 DOM 仍可读（无样式可用性）', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'calendar', nostyles: '1' });

    await expect(page.locator(cells)).toHaveCount(42);
    await expect(page.locator('[data-part="title"]')).toHaveText('2026年6月');
  });
});

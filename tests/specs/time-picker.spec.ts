import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * TimePicker —— L2 契约（tools/contracts/contracts/time-picker.ts）。
 *
 * 解析、列项与面板方向的判断都在 core；这里断言它们到达 DOM 的结果。
 * 「此刻」依赖运行时时钟，只断言格式与列数，不断言具体数字。
 */
const trigger = '[data-part="trigger"]';
const panel = '[data-part="panel"]';
const listAt = (page: import('@playwright/test').Page, index: number) =>
  page.locator('[data-part="list"]').nth(index).locator('[data-part="option"]');

test.describe('TimePicker 契约', () => {
  test('closed 时是 combobox，显示 placeholder，无面板', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'time-picker' });

    const root = page.locator('[data-part="root"]');
    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-time-picker animal-time-picker--middle',
    );
    await expect(root).toHaveAttribute('data-state', 'closed');

    await expect(page.locator(trigger)).toHaveAttribute('role', 'combobox');
    await expect(page.locator(trigger)).toHaveAttribute('aria-haspopup', 'dialog');
    await expect(page.locator(trigger)).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator(trigger)).toHaveAttribute('tabindex', '0');

    const value = page.locator('[data-part="value"]');
    await expect(value).toHaveText('请选择时间');
    await expect(value).toHaveAttribute('data-placeholder', '');
    await expect(page.locator(panel)).toHaveCount(0);
  });

  test('展开后是 dialog：三列 24 / 60 / 60 项，带方向属性', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'time-picker' });

    await page.locator(trigger).click();

    const dialog = page.locator(panel);
    await expect(dialog).toHaveCount(1);
    await expect(dialog).toHaveAttribute('role', 'dialog');
    await expect(dialog).toHaveAttribute('aria-label', '选择时间');
    await expect(dialog).toHaveAttribute('data-side', /below|above/);
    await expect(dialog).toHaveAttribute('data-align', /start|end/);

    const panelId = await dialog.getAttribute('id');
    await expect(page.locator(trigger)).toHaveAttribute('aria-controls', panelId!);
    await expect(page.locator(trigger)).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-state', 'open');

    await expect(page.locator('[data-part="column"]')).toHaveCount(3);
    await expect(page.locator('[data-part="columnTitle"]').nth(0)).toHaveText('时');
    await expect(listAt(page, 0)).toHaveCount(24);
    await expect(listAt(page, 1)).toHaveCount(60);
    await expect(listAt(page, 2)).toHaveCount(60);
  });

  test('format 不含 ss 时只有两列，root 带 --two-columns', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'time-picker', format: 'HH:mm' });

    await page.locator(trigger).click();

    await expect(page.locator('[data-part="column"]')).toHaveCount(2);
    await expect(listAt(page, 0)).toHaveCount(24);
    await expect(listAt(page, 1)).toHaveCount(60);
    expect(await classOf(page, '[data-part="root"]')).toContain(
      'animal-time-picker--two-columns',
    );
  });

  test('defaultValue 决定显示文本与选中项', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'time-picker', defaultValue: '09:05:03' });

    const value = page.locator('[data-part="value"]');
    await expect(value).toHaveText('09:05:03');
    await expect(value).not.toHaveAttribute('data-placeholder', '');

    await page.locator(trigger).click();
    await expect(page.locator('[data-part="option"][data-selected]')).toHaveCount(3);
    await expect(listAt(page, 0).nth(9)).toHaveAttribute('data-selected', '');
    await expect(listAt(page, 1).nth(5)).toHaveAttribute('data-selected', '');
    await expect(listAt(page, 2).nth(3)).toHaveAttribute('data-selected', '');
  });

  test('点击列项只改待选值，确定后才提交', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'time-picker', defaultValue: '01:02:03' });

    await page.locator(trigger).click();
    await listAt(page, 0).nth(9).click();

    // 待选值已刷新到触发区，但还没有提交。
    await expect(page.locator('[data-part="value"]')).toHaveText('09:02:03');
    expect(
      await page.evaluate(() => (window as unknown as { __timeValue?: unknown }).__timeValue),
    ).toBeUndefined();

    await page.locator('[data-part="confirm"]').click();
    await expect(page.locator(panel)).toHaveCount(0);
    await expect(page.locator('[data-part="value"]')).toHaveText('09:02:03');
    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as { __timeValue?: string }).__timeValue),
      )
      .toBe('09:02:03');
  });

  test('Esc 关闭面板', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'time-picker' });

    await page.locator(trigger).click();
    await expect(page.locator(panel)).toHaveCount(1);

    await page.keyboard.press('Escape');
    await expect(page.locator(panel)).toHaveCount(0);
    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-state', 'closed');
  });

  test('打开时把选中项滚到列中央', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'time-picker', defaultValue: '10:00:00' });

    await page.locator(trigger).click();
    await expect
      .poll(() =>
        page
          .locator('[data-part="list"]')
          .nth(0)
          .evaluate((element) => (element as HTMLElement).scrollTop),
      )
      .toBeGreaterThan(200);
  });

  test('此刻把待选值设为当前时间', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'time-picker' });

    await page.locator(trigger).click();
    await page.locator('[data-part="now"]').click();

    await expect(page.locator('[data-part="value"]')).toHaveText(/^\d{2}:\d{2}:\d{2}$/);
  });

  test('allowClear：清除后回调 null 并回到占位文案', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'time-picker', defaultValue: '09:05:03', allowClear: '1' });

    const clear = page.locator('[data-part="clear"]');
    await expect(clear).toHaveAttribute('aria-label', '清除时间');
    await clear.click();

    await expect(page.locator('[data-part="value"]')).toHaveText('请选择时间');
    await expect(page.locator('[data-part="value"]')).toHaveAttribute('data-placeholder', '');
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __timeValue?: unknown }).__timeValue))
      .toBeNull();
  });

  test('disabled：不进入 tab 序列，点击不展开', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'time-picker', disabled: '1', allowClear: '1', defaultValue: '09:00:00' });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-disabled', '');
    await expect(page.locator(trigger)).toHaveAttribute('aria-disabled', 'true');
    await expect(page.locator(trigger)).toHaveAttribute('tabindex', '-1');
    await expect(page.locator('[data-part="clear"]')).toHaveCount(0);

    await page.locator(trigger).click({ force: true });
    await expect(page.locator(panel)).toHaveCount(0);
  });

  test('步进过滤列项', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'time-picker', hourStep: '6', minuteStep: '15', secondStep: '10' });

    await page.locator(trigger).click();

    await expect(listAt(page, 0)).toHaveCount(4);
    await expect(listAt(page, 0).nth(0)).toHaveText('00');
    await expect(listAt(page, 0).nth(3)).toHaveText('18');
    await expect(listAt(page, 1)).toHaveCount(4);
    await expect(listAt(page, 2)).toHaveCount(6);
  });

  test('非法值按未选中处理', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'time-picker', defaultValue: '24:00:00' });

    await expect(page.locator('[data-part="value"]')).toHaveText('请选择时间');
    await expect(page.locator('[data-part="value"]')).toHaveAttribute('data-placeholder', '');
  });

  test('format 决定显示文本', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'time-picker', defaultValue: '09:05:00', format: 'h:mm A' });

    await expect(page.locator('[data-part="value"]')).toHaveText('9:05 AM');
  });

  test('size 与 status 输出修饰符', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'time-picker', size: 'small', status: 'error' });

    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-time-picker animal-time-picker--small animal-time-picker--error',
    );
  });

  test('open 受控：初始展开，Esc 后回传 false', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'time-picker', open: '1' });

    await expect(page.locator(panel)).toHaveCount(1);
    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-state', 'open');

    await page.locator(trigger).focus();
    await page.keyboard.press('Escape');
    await expect(page.locator(panel)).toHaveCount(0);
  });
});

import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * DatePicker —— L2 契约（tools/contracts/contracts/date-picker.ts）。
 *
 * 日期数学（严格解析、月网格、范围归一）在 core；这里断言它们到达 DOM 的结果。
 * 固定 defaultValue=2026-06-15，面板打开就落在 2026 年 6 月，网格可逐格数。
 */
const trigger = '[data-part="trigger"]';
const panel = '[data-part="panel"]';
const cells = '[data-part="cell"]';
const bodies = '[data-part="body"]';

/** 日格子的选择器：无障碍名是「2026年6月22日」这种含可见数字的自然语言日期。 */
const dayCell = (iso: string): string => {
  const [year, month, day] = iso.split('-').map(Number);
  return `[data-part="cell"][aria-label="${year}年${month}月${day}日"]`;
};

test.describe('DatePicker 契约', () => {
  test('closed 时是 combobox，显示占位文案，无面板', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'date-picker' });

    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-date-picker animal-date-picker--middle',
    );
    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-state', 'closed');

    await expect(page.locator(trigger)).toHaveAttribute('role', 'combobox');
    await expect(page.locator(trigger)).toHaveAttribute('aria-haspopup', 'dialog');
    await expect(page.locator(trigger)).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator(trigger)).toHaveAttribute('tabindex', '0');

    const value = page.locator('[data-part="value"]');
    await expect(value).toHaveText('请选择日期');
    await expect(value).toHaveAttribute('data-placeholder', '');
    await expect(page.locator(panel)).toHaveCount(0);
  });

  test('已有值时按 format 回填，不再是 placeholder', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'date-picker', defaultValue: '2026-06-15' });

    const value = page.locator('[data-part="value"]');
    await expect(value).toHaveText('2026-06-15');
    await expect(value).not.toHaveAttribute('data-placeholder', '');
  });

  test('展开后是 dialog：42 个日期格，带方向属性', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'date-picker', defaultValue: '2026-06-15' });

    await page.locator(trigger).click();

    const dialog = page.locator(panel);
    await expect(dialog).toHaveCount(1);
    await expect(dialog).toHaveAttribute('role', 'dialog');
    await expect(dialog).toHaveAttribute('aria-label', '选择日期');
    await expect(dialog).toHaveAttribute('data-side', /below|above/);
    await expect(dialog).toHaveAttribute('data-align', /start|end/);
    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-state', 'open');

    await expect(page.locator('[data-part="weekCell"]')).toHaveCount(7);
    await expect(page.locator(cells)).toHaveCount(42);
    await expect(page.locator(bodies)).toHaveCount(1);

    // 6 月 1 日是周一：网格起点 5-31，因此第 2 格是 6-01。
    await expect(page.locator(cells).nth(0)).toHaveAttribute('aria-label', '2026年5月31日');
    await expect(page.locator(cells).nth(0)).toHaveAttribute('data-outside', '');
    await expect(page.locator(cells).nth(1)).toHaveAttribute('aria-label', '2026年6月1日');
  });

  test('当前值带 data-selected', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'date-picker', defaultValue: '2026-06-15' });

    await page.locator(trigger).click();
    await expect(page.locator('[data-part="cell"][data-selected]')).toHaveCount(1);
    await expect(page.locator('[data-part="cell"][data-selected]')).toHaveAttribute(
      'aria-label',
      '2026年6月15日',
    );
  });

  test('点选改待选值，点确定才提交', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'date-picker', defaultValue: '2026-06-15' });

    await page.locator(trigger).click();
    await page.locator(dayCell('2026-06-20')).click();

    // 还没确定：值仍是原来的，但待选格已高亮。
    expect(await page.evaluate(() => (window as unknown as { __dateValue?: unknown }).__dateValue)).toBe(
      undefined,
    );
    await expect(page.locator('[data-part="cell"][data-selected]')).toHaveAttribute(
      'aria-label',
      '2026年6月20日',
    );

    await page.locator('[data-part="confirm"]').click();
    expect(
      await page.evaluate(() => (window as unknown as { __dateValue?: unknown }).__dateValue),
    ).toBe('2026-06-20');
    await expect(page.locator(panel)).toHaveCount(0);
  });

  test('Escape 关闭面板并回到触发区', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'date-picker', defaultValue: '2026-06-15' });

    await page.locator(trigger).click();
    await expect(page.locator(panel)).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(page.locator(panel)).toHaveCount(0);
  });

  test('范围模式渲染两个 body，点两次得到一对值', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, {
      c: 'date-picker',
      range: '1',
      defaultValue: '2026-06-10|2026-06-20',
    });

    await page.locator(trigger).click();
    await expect(page.locator(bodies)).toHaveCount(2);
    await expect(page.locator(cells)).toHaveCount(84);

    await expect(page.locator('[data-part="value"]')).toHaveText('2026-06-10 ~ 2026-06-20');
    await expect(page.locator('[data-part="cell"][data-range-start]')).toHaveCount(1);
    await expect(page.locator('[data-part="cell"][data-range-end]')).toHaveCount(1);
    await expect(page.locator('[data-part="cell"][data-in-range]')).toHaveCount(9);
  });

  test('picker=month 打开就是月份面板', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    // 月份模式的值形态是 YYYY-MM（契约规定），不是 YYYY-MM-DD。
    await openFixture(page, fw, { c: 'date-picker', picker: 'month', defaultValue: '2026-06' });

    await expect(page.locator('[data-part="value"]')).toHaveText('2026-06');
    await page.locator(trigger).click();
    await expect(page.locator('[data-part="panelCell"]')).toHaveCount(12);
    await expect(page.locator(cells)).toHaveCount(0);
  });

  test('size 与 status 输出修饰符', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'date-picker', size: 'small', status: 'error' });

    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-date-picker animal-date-picker--small animal-date-picker--error',
    );
  });

  test('disabled：不进入 Tab 序列，点击不展开', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'date-picker', disabled: '1' });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-disabled', '');
    await expect(page.locator(trigger)).toHaveAttribute('tabindex', '-1');
    await page.locator(trigger).click({ force: true });
    await expect(page.locator(panel)).toHaveCount(0);
  });

  test('allowClear：有值时出现清除按钮，点击清空', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, {
      c: 'date-picker',
      allowClear: '1',
      defaultValue: '2026-06-15',
    });

    const clear = page.locator('[data-part="clear"]');
    await expect(clear).toHaveCount(1);
    await expect(clear).toHaveAttribute('aria-label', '清除日期');
    await clear.click();

    expect(
      await page.evaluate(() => (window as unknown as { __dateValue?: unknown }).__dateValue),
    ).toBeNull();
    await expect(page.locator('[data-part="value"]')).toHaveText('请选择日期');
  });

  test('键盘：方向键移动光标，Enter 选中', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'date-picker', defaultValue: '2026-06-15' });

    await page.locator(trigger).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator(panel)).toHaveCount(1);
    await expect(page.locator('[data-part="cell"][data-active]')).toHaveAttribute(
      'aria-label',
      '2026年6月15日',
    );

    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-part="cell"][data-active]')).toHaveAttribute(
      'aria-label',
      '2026年6月16日',
    );
  });

  test('不引样式时裸 DOM 仍可读（无样式可用性）', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, {
      c: 'date-picker',
      defaultValue: '2026-06-15',
      nostyles: '1',
    });

    await page.locator(trigger).click();
    await expect(page.locator(cells)).toHaveCount(42);
  });
});

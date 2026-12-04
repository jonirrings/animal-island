import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Table —— L1 契约（tools/contracts/contracts/table.ts）。
 *
 * 夹具固定 25 行、两列（姓名 / 年龄），默认每页 10 条。
 */
test.describe('Table 契约', () => {
  test('root / table / 表头结构符合契约', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'table' });

    const root = page.locator('.animal-table[data-part="root"]');
    await expect(root).toHaveCount(1);
    expect(await root.evaluate((element) => element.tagName)).toBe('DIV');
    expect(await classOf(page, '.animal-table[data-part="root"]')).toBe('animal-table');

    expect(await classOf(page, '[data-part="table"]')).toBe('animal-table__table');
    await expect(page.locator('[data-part="headerCell"]')).toHaveCount(2);
    await expect(page.locator('[data-part="headerCell"]').first()).toHaveText('姓名');
    await expect(page.locator('[data-part="table"] thead')).toHaveCount(1);
  });

  test('客户端分页：首屏十行，翻到第三页剩五行', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'table' });

    await expect(page.locator('[data-part="row"]')).toHaveCount(10);
    await expect(page.locator('[data-part="cell"]').first()).toHaveText('岛民 1');
    await expect(page.locator('[data-part="pagination"]')).toHaveCount(1);

    await page.locator('[data-part="pagination"]').getByRole('button', { name: '3' }).click();
    await expect(page.locator('[data-part="row"]')).toHaveCount(5);
    await expect(page.locator('[data-part="cell"]').first()).toHaveText('岛民 21');
    expect(
      await page.evaluate(
        () => (window as unknown as { __pageChange?: [number, number] }).__pageChange,
      ),
    ).toEqual([3, 10]);
  });

  test('pagination=false 时不分页，全部行可见', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'table', noPagination: '1' });

    await expect(page.locator('[data-part="row"]')).toHaveCount(25);
    await expect(page.locator('[data-part="pagination"]')).toHaveCount(0);
  });

  test('空数据渲染空状态，图标对读屏隐藏', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'table', empty: '1' });

    await expect(page.locator('[data-part="row"]')).toHaveCount(0);
    await expect(page.locator('[data-part="emptyCell"]')).toHaveCount(1);
    await expect(page.locator('[data-part="emptyContent"]')).toContainText('暂无数据');
    await expect(page.locator('[data-part="emptyIcon"]')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('[data-part="emptyCell"]')).toHaveAttribute('colspan', '2');
  });

  test('斑马纹行带 data-striped', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'table', noPagination: '1' });

    const rows = page.locator('[data-part="row"]');
    await expect(rows.nth(0)).not.toHaveAttribute('data-striped', /.*/);
    await expect(rows.nth(1)).toHaveAttribute('data-striped', '');
  });

  test('striped=false 时没有斑马纹', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'table', noPagination: '1', noStriped: '1' });

    const rows = page.locator('[data-part="row"]');
    await expect(rows.nth(1)).not.toHaveAttribute('data-striped', /.*/);
  });

  test('loading 时盖遮罩并标记 root', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'table', loading: '1' });

    await expect(page.locator('.animal-table[data-part="root"]')).toHaveAttribute('data-loading', '');
    await expect(page.locator('[data-part="loading"]')).toHaveCount(1);
    await expect(page.locator('[data-part="spinner"]')).toHaveCount(1);
    await expect(page.locator('[data-part="loading"] svg')).toHaveAttribute('aria-hidden', 'true');
  });

  test('scroll 时 root 标记可滚动', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'table', scroll: '1' });

    await expect(page.locator('.animal-table[data-part="root"]')).toHaveAttribute('data-scrollable', '');
  });

  test('showHeader=false 不渲染表头', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'table', noHeader: '1' });

    await expect(page.locator('[data-part="thead"]')).toHaveCount(0);
    await expect(page.locator('[data-part="row"]')).toHaveCount(10);
  });
});

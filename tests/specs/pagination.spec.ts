import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Pagination —— L1 契约（tools/contracts/contracts/pagination.ts）。
 *
 * 夹具默认 100 条 / 每页 10 条（10 页），足够覆盖省略号。页码变化写进
 * `window.__pageChange`，每页条数变化写进 `window.__sizeChange`。
 */

async function pageChange(page: import('@playwright/test').Page) {
  return page.evaluate(
    () => (window as unknown as { __pageChange?: [number, number] }).__pageChange,
  );
}

test.describe('Pagination 契约', () => {
  test('root 是 nav，类名与无障碍名符合契约', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'pagination' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveCount(1);
    expect(await root.evaluate((element) => element.tagName)).toBe('NAV');
    await expect(root).toHaveAttribute('aria-label', '分页');
    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-pagination animal-pagination--orange',
    );
  });

  test('渲染页码序列与前后翻页按钮', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    // 5 页以内全部展开，不出现省略号。
    await openFixture(page, fw, { c: 'pagination', total: '50' });

    for (const pageNumber of [1, 2, 3, 4, 5]) {
      await expect(page.getByRole('button', { name: String(pageNumber), exact: true })).toBeVisible();
    }
    await expect(page.locator('[data-part="prev"]')).toHaveAttribute('aria-label', '上一页');
    await expect(page.locator('[data-part="next"]')).toHaveAttribute('aria-label', '下一页');
  });

  test('当前页带 data-active 与 aria-current', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'pagination', current: '3' });

    const active = page.getByRole('button', { name: '3', exact: true });
    await expect(active).toHaveAttribute('aria-current', 'page');
    await expect(active).toHaveAttribute('data-active', '');
    await expect(page.getByRole('button', { name: '1', exact: true })).not.toHaveAttribute(
      'data-active',
      /.*/,
    );
  });

  test('页数超过 7 页时两端显示省略号，且对读屏隐藏', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'pagination', total: '100', current: '5' });

    const ellipsis = page.locator('[data-part="ellipsis"]');
    await expect(ellipsis).toHaveCount(2);
    await expect(ellipsis.first()).toHaveText('···');
    await expect(ellipsis.first()).toHaveAttribute('aria-hidden', 'true');
    await expect(page.getByRole('button', { name: '1', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '10', exact: true })).toBeVisible();
  });

  test('点击页码触发 onChange 并移动高亮', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'pagination', total: '50' });

    await page.getByRole('button', { name: '3', exact: true }).click();
    await expect
      .poll(() => pageChange(page))
      .toEqual([3, 10]);
    await expect(page.getByRole('button', { name: '3', exact: true })).toHaveAttribute(
      'data-active',
      '',
    );
  });

  test('首页禁用上一页，末页禁用下一页', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'pagination', current: '1' });

    await expect(page.locator('[data-part="prev"]')).toBeDisabled();
    await expect(page.locator('[data-part="next"]')).toBeEnabled();
  });

  test('末页禁用下一页', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'pagination', current: '10' });

    await expect(page.locator('[data-part="prev"]')).toBeEnabled();
    await expect(page.locator('[data-part="next"]')).toBeDisabled();
  });

  test('showTotal 显示总条数', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'pagination', showTotal: '1' });

    await expect(page.locator('[data-part="total"]')).toHaveText('共 100 条');
    expect(await classOf(page, '[data-part="total"]')).toBe('animal-pagination__total');
  });

  test('每页条数切换器：展开、选择并回调', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'pagination', current: '10', sizeChanger: '1' });

    const trigger = page.locator('[data-part="sizeTrigger"]');
    await expect(trigger).toHaveAttribute('aria-label', '每页 10 条，10 条/页');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('[data-part="sizeChanger"]')).toHaveAttribute('data-open', '');
    await expect(page.getByRole('listbox', { name: '选择每页条数' })).toBeVisible();

    await page.getByRole('option', { name: '20 条/页' }).click();
    await expect(page.getByRole('listbox')).toHaveCount(0);
    expect(
      await page.evaluate(
        () => (window as unknown as { __sizeChange?: [number, number] }).__sizeChange,
      ),
    ).toEqual([5, 20]);
    expect(await pageChange(page)).toEqual([5, 20]);
  });

  test('Escape 关闭每页条数列表', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'pagination', sizeChanger: '1' });

    await page.locator('[data-part="sizeTrigger"]').click();
    await expect(page.getByRole('listbox')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toHaveCount(0);
  });

  test('快速跳转过滤非数字，回车跳页', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'pagination', quickJumper: '1' });

    const input = page.getByRole('textbox', { name: '跳转到指定页' });
    await input.fill('4a');
    await expect(input).toHaveValue('4');

    await input.press('Enter');
    await expect.poll(() => pageChange(page)).toEqual([4, 10]);
    await expect(input).toHaveValue('');
  });

  test('disabled 禁用全部交互', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'pagination', current: '2', disabled: '1' });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-disabled', '');
    await expect(page.locator('[data-part="prev"]')).toBeDisabled();
    await expect(page.locator('[data-part="next"]')).toBeDisabled();
    await expect(page.getByRole('button', { name: '3', exact: true })).toBeDisabled();
  });
});

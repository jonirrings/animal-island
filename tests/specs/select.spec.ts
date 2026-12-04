import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Select —— L2 契约（tools/contracts/contracts/select.ts）。
 *
 * 过滤、键盘索引与浮层方向的判断都在 core；这里只断言它们到达 DOM 的结果：
 * 类名、data-*、aria-*，以及方向属性 data-side / data-align。
 */
const trigger = '[data-part="trigger"]';
const dropdown = '[data-part="dropdown"]';
const optionEls = '[data-part="option"]';

test.describe('Select 契约', () => {
  test('closed 时渲染 combobox 触发区，无下拉', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'select' });

    const root = page.locator('[data-part="root"]');
    expect(await classOf(page, '[data-part="root"]')).toBe('animal-select');
    await expect(root).toHaveAttribute('data-state', 'closed');

    await expect(page.locator(trigger)).toHaveAttribute('role', 'combobox');
    await expect(page.locator(trigger)).toHaveAttribute('tabindex', '0');
    await expect(page.locator(trigger)).toHaveAttribute('aria-haspopup', 'listbox');
    await expect(page.locator(trigger)).toHaveAttribute('aria-expanded', 'false');

    await expect(page.locator('[data-part="value"]')).toHaveText('请选择');
    await expect(page.locator('[data-part="value"]')).toHaveAttribute('data-placeholder', '');
    await expect(page.locator(dropdown)).toHaveCount(0);
  });

  test('展开后是 listbox，选项数量与 aria-selected 正确', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'select', defaultValue: 'banana' });

    await page.locator(trigger).click();

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-state', 'open');
    await expect(page.locator(trigger)).toHaveAttribute('aria-expanded', 'true');

    const listbox = page.locator(dropdown);
    await expect(listbox).toHaveAttribute('role', 'listbox');
    const listboxId = await listbox.getAttribute('id');
    await expect(page.locator(trigger)).toHaveAttribute('aria-controls', listboxId!);

    await expect(page.locator(optionEls)).toHaveCount(3);
    await expect(page.locator(optionEls).nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator(optionEls).nth(1)).toHaveAttribute('data-selected', '');
    await expect(page.locator(optionEls).nth(0)).toHaveAttribute('aria-selected', 'false');
  });

  test('点击选项回填、关闭并触发 change', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'select' });

    await page.locator(trigger).click();
    await page.locator(optionEls).nth(2).click();

    await expect(page.locator(dropdown)).toHaveCount(0);
    await expect(page.locator('[data-part="value"]')).toHaveText('樱桃');
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __selectValue?: string }).__selectValue))
      .toBe('cherry');
  });

  test('键盘：ArrowDown 打开并高亮，Enter 选中', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'select' });

    await page.locator(trigger).focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator(dropdown)).toHaveCount(1);
    await expect(page.locator(optionEls).nth(0)).toHaveAttribute('data-active', '');
    // aria-activedescendant 指向高亮项。
    const firstId = await page.locator(optionEls).nth(0).getAttribute('id');
    await expect(page.locator(trigger)).toHaveAttribute('aria-activedescendant', firstId!);

    await page.keyboard.press('ArrowDown');
    await expect(page.locator(optionEls).nth(1)).toHaveAttribute('data-active', '');

    await page.keyboard.press('Enter');
    await expect(page.locator(dropdown)).toHaveCount(0);
    await expect(page.locator('[data-part="value"]')).toHaveText('Banana');
  });

  test('键盘：ArrowUp 从第一项回绕到最后一项', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'select' });

    await page.locator(trigger).focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowUp');
    await expect(page.locator(optionEls).nth(2)).toHaveAttribute('data-active', '');
  });

  test('Esc 关闭下拉', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'select' });

    await page.locator(trigger).click();
    await expect(page.locator(dropdown)).toHaveCount(1);

    await page.keyboard.press('Escape');
    await expect(page.locator(dropdown)).toHaveCount(0);
    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-state', 'closed');
  });

  test('showSearch：输入即过滤，命中项数量变化', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'select', showSearch: '1' });

    const input = page.locator('[data-part="search"]');
    await expect(input).toHaveAttribute('role', 'combobox');
    await expect(input).toHaveAttribute('aria-autocomplete', 'list');

    await input.fill('ban');
    await expect(page.locator(optionEls)).toHaveCount(1);
    await expect(page.locator(optionEls).nth(0)).toContainText('Banana');
  });

  test('showSearch 无命中时渲染禁用的 notFound 选项', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'select', showSearch: '1' });

    await page.locator('[data-part="search"]').fill('zzz');
    await expect(page.locator(optionEls)).toHaveCount(0);

    const notFound = page.locator('[data-part="notFound"]');
    await expect(notFound).toHaveText('暂无数据');
    await expect(notFound).toHaveAttribute('role', 'option');
    await expect(notFound).toHaveAttribute('aria-disabled', 'true');
  });

  test('allowClear：悬停后出现清除按钮，点击清空', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'select', defaultValue: 'apple', allowClear: '1' });

    // 清除按钮仅在悬停时出现；fixture 已把根节点放在视口内。
    await page.locator('[data-part="root"]').hover();
    const clear = page.locator('[data-part="clear"]');
    await expect(clear).toHaveCount(1);
    await expect(clear).toHaveAttribute('aria-label', '清除');

    await clear.click();
    await expect(page.locator('[data-part="value"]')).toHaveText('请选择');
  });

  test('disabled：不进入 tab 序列，点击不展开', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'select', disabled: '1' });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-disabled', '');
    await expect(page.locator(trigger)).toHaveAttribute('aria-disabled', 'true');
    await expect(page.locator(trigger)).not.toHaveAttribute('tabindex', '0');

    await page.locator(trigger).click({ force: true });
    await expect(page.locator(dropdown)).toHaveCount(0);
  });

  test('variant=game 输出修饰符，下拉带方向属性', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'select', variant: 'game' });

    expect(await classOf(page, '[data-part="root"]')).toBe('animal-select animal-select--game');

    await page.locator(trigger).click();
    const listbox = page.locator(dropdown);
    await expect(listbox).toHaveAttribute('data-side', /below|above|center/);
    await expect(listbox).toHaveAttribute('data-align', /right|left/);
  });

  /**
   * game 变体的垂直居中只在上方也容得下面板时出现。
   * fixture 把触发区放在页面顶部（padding 60），这里先把容器推下去构造场景 ——
   * 位置计算本身在 core，这里只验证它到 DOM 的结果。
   */
  test('variant=game 在空间充裕时与触发区垂直居中', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await page.setViewportSize({ width: 1000, height: 1400 });
    await openFixture(page, fw, { c: 'select', variant: 'game' });

    await page.evaluate(() => {
      const root = document.querySelector('[data-part="root"]');
      const box = root?.parentElement as HTMLElement | undefined;
      if (box) box.style.marginTop = '500px';
    });

    await page.locator(trigger).click();
    await expect(page.locator(dropdown)).toHaveAttribute('data-side', 'center');
    await expect(page.locator(dropdown)).toHaveAttribute('data-align', 'right');
  });

  test('ariaLabel 透传到触发区', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'select' });

    await expect(page.locator(trigger)).toHaveAttribute('aria-label', '岛屿选择');
  });
});

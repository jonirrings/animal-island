import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Checkbox / Radio / Switch / Rate —— L1 表单组件契约
 * （tools/contracts/contracts/{checkbox,radio,switch,rate}.ts）。
 *
 * 四个组件共用同一份 fixture 选项集（选项一 / 选项二 / 选项三），
 * 状态一律 data-*，受控由「是否传 value / checked」判定。
 */

const READ_VALUE = () =>
  (window as unknown as { __formValue?: unknown }).__formValue;

test.describe('Checkbox 契约', () => {
  test('root 带尺寸修饰符与 data-part', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'checkbox', size: 'small' });

    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-checkbox animal-checkbox--small',
    );
    await expect(page.locator('[data-part="root"]')).toHaveAttribute('role', 'group');
  });

  test('vertical 追加方向修饰符', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'checkbox', direction: 'vertical' });

    await expect(page.locator('[data-part="root"]')).toHaveClass(/animal-checkbox--vertical/);
  });

  test('每项渲染 item / box / input / mark / label', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'checkbox' });

    await expect(page.locator('[data-part="item"]')).toHaveCount(3);
    expect(await classOf(page, '[data-part="item"]')).toBe('animal-checkbox__item');
    expect(await classOf(page, '[data-part="input"]')).toBe('animal-checkbox__input');
    expect(await classOf(page, '[data-part="mark"]')).toBe('animal-checkbox__mark');
    expect(await classOf(page, '[data-part="label"]')).toBe('animal-checkbox__label');
  });

  test('未选中项不带 data-checked，选中项带', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'checkbox', value: 'a' });

    await expect(page.locator('[data-part="item"]').nth(0)).toHaveAttribute('data-checked', '');
    await expect(page.locator('[data-part="item"]').nth(1)).not.toHaveAttribute('data-checked');
  });

  test('点击未选中项勾选并派发完整数组', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'checkbox', value: 'a' });

    await page.locator('[data-part="item"]').nth(1).click();
    await expect(page.locator('[data-part="item"]').nth(1)).toHaveAttribute('data-checked', '');

    const value = await page.evaluate(READ_VALUE);
    expect(Array.isArray(value)).toBe(true);
    expect(value).toEqual(['a', 'b']);
  });

  test('再次点击已选中项取消勾选', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'checkbox', value: 'a,b' });

    await page.locator('[data-part="item"]').nth(0).click();
    await expect(page.locator('[data-part="item"]').nth(0)).not.toHaveAttribute('data-checked');

    expect(await page.evaluate(READ_VALUE)).toEqual(['b']);
  });

  test('受控时点击不改内部状态', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'checkbox', value: 'a', controlled: '1' });

    await page.locator('[data-part="item"]').nth(1).click();
    // 父级没有回写 value，所以视觉上必须保持原样。
    await expect(page.locator('[data-part="item"]').nth(1)).not.toHaveAttribute('data-checked');
    expect(await page.evaluate(READ_VALUE)).toEqual(['a', 'b']);
  });

  test('选项级禁用不可切换', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'checkbox', disableB: '1' });

    const item = page.locator('[data-part="item"]').nth(1);
    await expect(item).toHaveAttribute('data-disabled', '');
    // 原生 disabled 的 input 不可点击（Playwright 会一直等 actionable），
    // 因此断言原生属性 + 强制点一次确认状态没变。
    await expect(page.locator('[data-part="input"]').nth(1)).toBeDisabled();
    await item.click({ force: true });
    await expect(item).not.toHaveAttribute('data-checked');
    expect(await page.evaluate(READ_VALUE)).toBeUndefined();
  });

  test('组级禁用把所有项标成 data-disabled', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'checkbox', disabled: '1' });

    for (let index = 0; index < 3; index += 1) {
      await expect(page.locator('[data-part="item"]').nth(index)).toHaveAttribute(
        'data-disabled',
        '',
      );
    }
  });
});

test.describe('Radio 契约', () => {
  test('root 是 radiogroup 且带尺寸修饰符', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'radio', size: 'large' });

    expect(await classOf(page, '[data-part="root"]')).toBe('animal-radio animal-radio--large');
    await expect(page.locator('[data-part="root"]')).toHaveAttribute('role', 'radiogroup');
  });

  test('每项渲染 item / input / dot / label', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'radio' });

    await expect(page.locator('[data-part="item"]')).toHaveCount(3);
    expect(await classOf(page, '[data-part="input"]')).toBe('animal-radio__input');
    expect(await classOf(page, '[data-part="label"]')).toBe('animal-radio__label');
  });

  test('只有已选项在 Tab 序列里（roving tabindex）', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'radio', value: 'b' });

    await expect(page.locator('[data-part="input"]').nth(0)).toHaveAttribute('tabindex', '-1');
    await expect(page.locator('[data-part="input"]').nth(1)).toHaveAttribute('tabindex', '0');
    await expect(page.locator('[data-part="input"]').nth(2)).toHaveAttribute('tabindex', '-1');
  });

  test('未选中时第一项是唯一的 Tab 停靠点', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'radio', value: '' });

    await expect(page.locator('[data-part="input"]').nth(0)).toHaveAttribute('tabindex', '0');
    await expect(page.locator('[data-part="input"]').nth(1)).toHaveAttribute('tabindex', '-1');
  });

  test('点击切换选中并派发新值', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'radio', value: 'a' });

    await page.locator('[data-part="item"]').nth(1).click();
    await expect(page.locator('[data-part="item"]').nth(1)).toHaveAttribute('data-checked', '');
    await expect(page.locator('[data-part="item"]').nth(0)).not.toHaveAttribute('data-checked');

    expect(await page.evaluate(READ_VALUE)).toBe('b');
  });

  test('方向键移动到下一项并选中', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'radio', value: 'a' });

    await page.locator('[data-part="input"]').nth(0).focus();
    await page.keyboard.press('ArrowRight');

    await expect(page.locator('[data-part="item"]').nth(1)).toHaveAttribute('data-checked', '');
    expect(await page.evaluate(READ_VALUE)).toBe('b');
  });

  test('受控时点击不改内部状态', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'radio', value: 'a', controlled: '1' });

    await page.locator('[data-part="item"]').nth(1).click();
    await expect(page.locator('[data-part="item"]').nth(0)).toHaveAttribute('data-checked', '');
    expect(await page.evaluate(READ_VALUE)).toBe('b');
  });
});

test.describe('Switch 契约', () => {
  test('root 是 button + role=switch，带尺寸修饰符', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'switch', size: 'small' });

    expect(await classOf(page, '[data-part="root"]')).toBe('animal-switch animal-switch--small');
    await expect(page.locator('[data-part="root"]')).toHaveAttribute('role', 'switch');
    expect(await classOf(page, '[data-part="handle"]')).toBe('animal-switch__handle');
    expect(await classOf(page, '[data-part="inner"]')).toBe('animal-switch__inner');
  });

  test('未选中时 aria-checked=false 且不带 data-checked', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'switch' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('aria-checked', 'false');
    await expect(root).not.toHaveAttribute('data-checked');
  });

  test('点击切换到选中并派发 true', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'switch' });

    await page.locator('[data-part="root"]').click();
    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('aria-checked', 'true');
    await expect(root).toHaveAttribute('data-checked', '');

    expect(await page.evaluate(READ_VALUE)).toBe(true);
  });

  test('Space 切换', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'switch' });

    await page.locator('[data-part="root"]').focus();
    await page.keyboard.press('Space');

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('aria-checked', 'true');
  });

  test('loading 时点击不切换，但节点仍可聚焦', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'switch', loading: '1' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-loading', '');
    await expect(root).toHaveAttribute('aria-busy', 'true');
    await expect(root).not.toBeDisabled();

    await root.click();
    await expect(root).toHaveAttribute('aria-checked', 'false');
    expect(await page.evaluate(READ_VALUE)).toBeUndefined();
  });

  test('disabled 时不可点击且不带 data-checked', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'switch', disabled: '1' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toBeDisabled();
    await expect(root).toHaveAttribute('data-disabled', '');

    await root.click({ force: true });
    await expect(root).toHaveAttribute('aria-checked', 'false');
  });

  test('checkedChildren / unCheckedChildren 渲染在 inner 里', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'switch', offText: '关' });

    await expect(page.locator('[data-part="inner"]')).toHaveText('关');
  });

  test('受控时点击不改内部状态', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'switch', controlled: '1' });

    await page.locator('[data-part="root"]').click();
    await expect(page.locator('[data-part="root"]')).toHaveAttribute('aria-checked', 'false');
    expect(await page.evaluate(READ_VALUE)).toBe(true);
  });
});

test.describe('Rate 契约', () => {
  test('root 是 radiogroup，带尺寸修饰符', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'rate', size: 'small' });

    expect(await classOf(page, '[data-part="root"]')).toBe('animal-rate animal-rate--small');
    await expect(page.locator('[data-part="root"]')).toHaveAttribute('role', 'radiogroup');
  });

  test('count 决定星星数量，part 类名符合契约', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'rate', count: '3' });

    await expect(page.locator('[data-part="item"]')).toHaveCount(3);
    expect(await classOf(page, '[data-part="item"]')).toBe('animal-rate__item');
    expect(await classOf(page, '[data-part="input"]')).toBe('animal-rate__input');
    expect(await classOf(page, '[data-part="star"]')).toBe('animal-rate__star');
  });

  test('已点亮的星星带 data-active', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'rate', value: '3' });

    for (let index = 0; index < 5; index += 1) {
      const item = page.locator('[data-part="item"]').nth(index);
      if (index < 3) await expect(item).toHaveAttribute('data-active', '');
      else await expect(item).not.toHaveAttribute('data-active');
    }
  });

  test('点击星星设值', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'rate', value: '0' });

    await page.locator('[data-part="item"]').nth(3).click();
    expect(await page.evaluate(READ_VALUE)).toBe(4);
    await expect(page.locator('[data-part="item"]').nth(3)).toHaveAttribute('data-active', '');
  });

  test('再次点击同一颗星归零（allowClear 默认开启）', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'rate', value: '3' });

    await page.locator('[data-part="item"]').nth(2).click();
    expect(await page.evaluate(READ_VALUE)).toBe(0);
  });

  test('noClear 时再次点击不清零', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'rate', value: '3', noClear: '1' });

    await page.locator('[data-part="item"]').nth(2).click();
    expect(await page.evaluate(READ_VALUE)).not.toBe(0);
  });

  test('只读时 root 带 data-readonly 且不响应点击', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'rate', value: '2', readonly: '1' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-readonly', '');
    await expect(root).toHaveAttribute('aria-readonly', 'true');

    await page.locator('[data-part="item"]').nth(4).click({ force: true });
    expect(await page.evaluate(READ_VALUE)).toBeUndefined();
  });

  test('ArrowRight 加分且不超过 count', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'rate', value: '4', count: '5' });

    await page.locator('[data-part="input"]').nth(3).focus();
    await page.keyboard.press('ArrowRight');
    expect(await page.evaluate(READ_VALUE)).toBe(5);

    await page.keyboard.press('ArrowRight');
    expect(await page.evaluate(READ_VALUE)).toBe(5);
  });

  test('ArrowLeft 减分下限为 1，不归零', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'rate', value: '2' });

    await page.locator('[data-part="input"]').nth(1).focus();
    await page.keyboard.press('ArrowLeft');
    expect(await page.evaluate(READ_VALUE)).toBe(1);

    await page.keyboard.press('ArrowLeft');
    expect(await page.evaluate(READ_VALUE)).toBe(1);
  });

  test('受控时点击不改内部状态', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'rate', value: '2', controlled: '1' });

    await page.locator('[data-part="item"]').nth(4).click();
    // 点击会顺带触发 mouseenter，悬停预览也会点亮星星；
    // 先把指针移走，读到的才是「已提交值」对应的状态。
    await page.mouse.move(0, 0);

    await expect(page.locator('[data-part="item"]').nth(1)).toHaveAttribute('data-active', '');
    await expect(page.locator('[data-part="item"]').nth(4)).not.toHaveAttribute('data-active');
    expect(await page.evaluate(READ_VALUE)).toBe(5);
  });
});

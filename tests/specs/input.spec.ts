import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Input —— L1 契约（tools/contracts/contracts/input.ts）。
 *
 * 受控/非受控、清除通道与状态表达是三条硬约束。
 */

// Svelte / Solid 的 fixture 首次访问要现场编译，冷启动可能超过默认 30s 导航超时。
// 这是 dev server 的编译成本，不是组件行为，因此放宽导航超时而不是放宽断言。
test.beforeEach(async ({ page }) => {
  page.setDefaultNavigationTimeout(90_000);
});

test.describe('Input 契约', () => {
  test('根元素类名：块 → size，data-part 在 root 与 inner 上', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'input', size: 'large' });

    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-input animal-input--large',
    );
    await expect(page.locator('[data-part="input"]')).toHaveClass(/animal-input__inner/);
  });

  test('shadow 用 data-shadow，默认没有', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'input' });
    await expect(page.locator('[data-part="root"]')).not.toHaveAttribute('data-shadow', '');

    await openFixture(page, fw, { c: 'input', shadow: '1' });
    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-shadow', '');
  });

  test('status=error 时 data-status 与 aria-invalid', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'input', status: 'error' });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-status', 'error');
    await expect(page.locator('[data-part="input"]')).toHaveAttribute('aria-invalid', 'true');
  });

  test('非受控输入更新值与 onChange', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'input' });

    const input = page.locator('[data-part="input"]');
    await input.fill('hello');
    await expect(input).toHaveValue('hello');
    const reported = await page.evaluate(
      () => (window as unknown as { __inputValue?: string }).__inputValue,
    );
    expect(reported).toBe('hello');
  });

  test('allowClear 非空时渲染清除按钮，文案默认「清除」', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'input', allowClear: '1', defaultValue: 'abc' });

    const clear = page.locator('[data-part="clear"]');
    await expect(clear).toHaveCount(1);
    await expect(clear).toHaveAttribute('aria-label', '清除');
    expect(await classOf(page, '[data-part="clear"]')).toBe('animal-input__clear');
  });

  test('点击清除后值为空', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'input', allowClear: '1', defaultValue: 'abc' });

    await page.locator('[data-part="clear"]').click();
    await expect(page.locator('[data-part="input"]')).toHaveValue('');
  });

  test('disabled 用 data-disabled 且不渲染清除按钮', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'input', allowClear: '1', defaultValue: 'abc', disabled: '1' });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-disabled', '');
    await expect(page.locator('[data-part="clear"]')).toHaveCount(0);
    await expect(page.locator('[data-part="input"]')).toBeDisabled();
  });

  test('prefix / suffix 渲染在各自 part 里', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'input', prefix: '1', suffix: '1' });

    await expect(page.locator('[data-part="prefix"]')).toHaveText('P');
    await expect(page.locator('[data-part="suffix"]')).toHaveText('S');
  });

  test('不引样式时裸 DOM 仍可用', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'input', defaultValue: '裸输入', nostyles: '1' });

    await expect(page.locator('[data-part="input"]')).toHaveValue('裸输入');
    await expect(page.locator('input')).toBeVisible();
  });
});

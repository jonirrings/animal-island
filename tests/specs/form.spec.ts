import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Form —— L2 契约（tools/contracts/contracts/form.ts）。
 *
 * 字段状态机在 core；这里只断言它到达 DOM 的结果：类名、data-*、
 * label 与控件的关联、校验失败后的错误文案、以及 reset 之后的状态回落。
 *
 * 夹具用 `preset` 切场景：
 *   缺省      → 两个字段（username 必填 / age 数字且 >= 18）+ submit + reset
 *   layout=vertical / inline → 布局
 *   grid=1    → labelCol 6 / wrapperCol 10 + offset 2
 *   flags=1   → 一个 hidden 字段与一个 noStyle 字段
 */
const item = (name: string) => `[data-field-name="${name}"]`;
const help = '.animal-form__help';
const result = '[data-part="result"]';
const failed = '[data-part="failed"]';

test.describe('Form 契约', () => {
  test('root 带布局与尺寸修饰符', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'form' });

    expect(await classOf(page, 'form.animal-form')).toBe(
      'animal-form animal-form--horizontal animal-form--middle',
    );
    await expect(page.locator('form.animal-form')).toHaveCount(1);
  });

  test('item 的 field-name / 布局 / 尺寸', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'form' });

    await expect(page.locator(item('username'))).toHaveCount(1);
    expect(await classOf(page, item('username'))).toBe(
      'animal-form__item animal-form__item--horizontal animal-form__item--middle',
    );
    await expect(page.locator(item('age'))).toHaveCount(1);
  });

  test('label 通过 for 关联控件，必填带 data-required', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'form' });

    const label = page.locator(`${item('username')} > .animal-form__label`);
    await expect(label).toHaveCount(1);
    expect(await label.getAttribute('for')).toBe('username');
    expect(await label.getAttribute('data-required')).toBe('');
    expect(await label.getAttribute('data-colon')).toBe('');
    await expect(page.locator('#username')).toHaveCount(1);

    // age 没有 required，不该有星号
    expect(
      await page.locator(`${item('age')} > .animal-form__label`).getAttribute('data-required'),
    ).toBeNull();
  });

  test('空表单提交：先 validating 后落到 error，help 显示默认文案', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'form' });

    await page.click('[data-part="submit"]');

    await expect(page.locator(item('username'))).toHaveAttribute('data-status', 'error');
    await expect(page.locator(`${item('username')} ${help}`)).toHaveText('此项为必填');
    await expect(page.locator(failed)).toHaveText(/username/);
    // 未触碰过的字段不该提前报错
    await expect(page.locator(item('age'))).not.toHaveAttribute('data-status', 'error');
  });

  test('aria-errormessage 在错误时指向 help 节点', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'form' });

    await expect(page.locator('#username')).not.toHaveAttribute('aria-errormessage');
    await page.click('[data-part="submit"]');
    await expect(page.locator('#username')).toHaveAttribute('aria-errormessage', 'username_help');
    await expect(page.locator('#username_help')).toHaveText('此项为必填');
  });

  test('填好后提交：onFinish 拿到全部字段值，错误消失', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'form' });

    await page.fill('#username', 'tom');
    await page.fill('#age', '20');
    await page.click('[data-part="submit"]');

    await expect(page.locator(result)).toHaveText(/tom/);
    await expect(page.locator(result)).toHaveText(/20/);
    await expect(page.locator(item('username'))).not.toHaveAttribute('data-status', 'error');
  });

  test('年龄低于下限时按 rules 报错', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'form' });

    await page.fill('#username', 'tom');
    await page.fill('#age', '10');
    await page.click('[data-part="submit"]');

    await expect(page.locator(item('age'))).toHaveAttribute('data-status', 'error');
    await expect(page.locator(`${item('age')} ${help}`)).toHaveText('不能少于 18');
    await expect(page.locator(result)).toHaveCount(0);
  });

  test('reset 回到初始值并清掉错误', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'form', preset: 'initial' });

    await expect(page.locator('#username')).toHaveValue('tom');
    await page.fill('#username', '');
    await page.click('[data-part="submit"]');
    await expect(page.locator(item('username'))).toHaveAttribute('data-status', 'error');

    await page.click('[data-part="reset"]');
    await expect(page.locator('#username')).toHaveValue('tom');
    await expect(page.locator(item('username'))).not.toHaveAttribute('data-status', 'error');
  });

  test('vertical 布局：item 带对应修饰符，label 块级排布', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'form', layout: 'vertical' });

    expect(await classOf(page, 'form.animal-form')).toBe(
      'animal-form animal-form--vertical animal-form--middle',
    );
    expect(await classOf(page, item('username'))).toBe(
      'animal-form__item animal-form__item--vertical animal-form__item--middle',
    );
  });

  test('labelCol / wrapperCol 换算成 24 列栅格', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'form', grid: '1' });

    const labelStyle = await page
      .locator(`${item('username')} > .animal-form__label`)
      .getAttribute('style');
    expect(labelStyle).toContain('grid-column: 1 / span 6');
    expect(labelStyle).toContain('text-align: right');

    const controlStyle = await page
      .locator(`${item('username')} > .animal-form__control`)
      .getAttribute('style');
    expect(controlStyle).toContain('grid-column: 9 / span 10');
  });

  test('hidden 不渲染；noStyle 不渲染 item 外壳但保留 help', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'form', flags: '1' });

    await expect(page.locator(item('token'))).toHaveCount(0);
    await expect(page.locator('#token')).toHaveCount(0);

    await expect(page.locator(item('nickname'))).toHaveCount(0);
    await expect(page.locator('#nickname')).toHaveCount(1);

    await page.click('[data-part="submit"]');
    await expect(page.locator('.animal-form__help')).toHaveText('此项为必填');
  });
});

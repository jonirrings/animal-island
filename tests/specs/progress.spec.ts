import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Progress —— L0 契约（tools/contracts/contracts/progress.ts）。
 *
 * 无障碍（role + aria-valuenow）与「场景图只输出 data-scene」是两条硬约束。
 */

test.describe('Progress 契约', () => {
  test('根元素是 progressbar，aria 值完整', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'progress', percent: '42' });

    const root = page.getByRole('progressbar');
    await expect(root).toHaveAttribute('aria-valuemin', '0');
    await expect(root).toHaveAttribute('aria-valuemax', '100');
    await expect(root).toHaveAttribute('aria-valuenow', '42');
    await expect(root).toHaveAttribute('aria-valuetext', '42%');
    expect(await classOf(page, '[data-part="root"]')).toContain('animal-progress');
  });

  test('percent 越界被夹到 0–100', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'progress', percent: '150' });
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');

    await openFixture(page, fw, { c: 'progress', percent: '-20' });
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  });

  test('fill 宽度跟 percent 一致', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'progress', percent: '40' });

    const width = await page
      .locator('[data-part="fill"]')
      .evaluate((el) => (el as HTMLElement).style.width);
    expect(width).toBe('40%');
  });

  test('variant 只输出 data-scene，不内联图片 URL', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'progress', percent: '40', variant: 'starry-camp' });

    const fill = page.locator('[data-part="fill"]');
    await expect(fill).toHaveAttribute('data-scene', 'starry-camp');
    const background = await fill.evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(background.includes('data:')).toBe(false);
  });

  test('tone 输出到 data-tone，默认 mint', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);

    await openFixture(page, fw, { c: 'progress', percent: '40' });
    await expect(page.locator('[data-part="fill"]')).toHaveAttribute('data-tone', 'mint');

    for (const tone of ['yellow', 'green', 'brown', 'pink']) {
      await openFixture(page, fw, { c: 'progress', percent: '40', tone });
      await expect(page.locator('[data-part="fill"]')).toHaveAttribute('data-tone', tone);
    }
  });

  test('tone 在 fill 上真实着色，mint 不着色', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);

    await openFixture(page, fw, { c: 'progress', percent: '40', tone: 'yellow' });
    const yellow = await page
      .locator('[data-part="fill"]')
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(yellow).toBe('rgb(253, 202, 73)');

    // mint 回落到默认渐变：背景色透明，由 background-image 承担视觉
    await openFixture(page, fw, { c: 'progress', percent: '40', tone: 'mint' });
    const mint = await page
      .locator('[data-part="fill"]')
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(mint).toBe('rgba(0, 0, 0, 0)');
  });

  test('variant 的场景图优先于 tone 的纯色', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'progress', percent: '40', tone: 'yellow', variant: 'starry-camp' });

    // fixture 不装场景图资源，这里显式赋值变量，验证「场景图确实盖在 tone 之上」。
    // 不赋值时 var() 解析失败会退成 none，测不出层级关系。
    await page.evaluate(() => {
      document
        .querySelector('[data-part="root"]')!
        .setAttribute('style', '--animal-scene-starry-camp: linear-gradient(rgb(1, 2, 3), rgb(4, 5, 6))');
    });

    const backgroundImage = await page
      .locator('[data-part="fill"]')
      .evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(backgroundImage).toContain('linear-gradient');
    expect(backgroundImage).not.toBe('none');
  });

  test('showInfo=false 不渲染文字', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'progress', percent: '40', noInfo: '1' });

    await expect(page.locator('[data-part="info"]')).toHaveCount(0);
  });

  test('infoPosition=top 时文字在 track 之前', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'progress', percent: '40', infoPosition: 'top' });

    const order = await page
      .locator('[data-part="row"]')
      .evaluate((el) =>
        Array.from(el.children).map((child) => child.getAttribute('data-part')),
      );
    expect(order).toEqual(['info', 'track']);
  });

  test('duration=0 用 data-no-transition 表达', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'progress', duration: '0' });

    const fill = page.locator('[data-part="fill"]');
    await expect(fill).toHaveAttribute('data-no-transition', '');
    expect(await classOf(page, '[data-part="fill"]')).not.toContain('--no-transition');
  });

  test('wave 开启时渲染装饰波层', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'progress', percent: '40', wave: '1' });

    const wave = page.locator('[data-part="wave"]');
    await expect(wave).toHaveCount(1);
    await expect(wave).toHaveAttribute('aria-hidden', 'true');
  });
});

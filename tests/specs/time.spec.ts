import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Time —— L1 契约（tools/contracts/contracts/time.ts）。
 *
 * 时钟显示的是运行时的当前时间，因此这里不断言具体数字，只断言格式与结构。
 * 挂载后第一帧是 `--:--` 占位，`expect` 的重试会等到真实值出现。
 */
test.describe('Time 契约', () => {
  test('root 是 div，role=timer，aria-live=off，类名与契约一致', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'time' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveCount(1);
    expect(await root.evaluate((element) => element.tagName)).toBe('DIV');
    await expect(root).toHaveAttribute('role', 'timer');
    await expect(root).toHaveAttribute('aria-live', 'off');
    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-time animal-time--default',
    );
  });

  test('时钟渲染 HH:MM，冒号是独立 part', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'time' });

    await expect(page.locator('[data-part="clock"]')).toHaveText(/^\d{2}:\d{2}$/);
    await expect(page.locator('[data-part="colon"]')).toHaveText(':');
    expect(await classOf(page, '[data-part="clock"]')).toBe('animal-time__clock');
  });

  test('默认变体渲染英文星期与月日', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'time' });

    await expect(page.locator('[data-part="weekday"]')).toHaveText(/^[A-Z][a-z]+$/);
    await expect(page.locator('[data-part="monthDay"]')).toHaveText(/^[A-Z][a-z]{2} \d{1,2}$/);
    await expect(page.locator('[data-part="dot"]')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('[data-part="dot"]')).toHaveText('·');
    await expect(page.locator('[data-part="date"]')).toHaveCount(1);
    await expect(page.locator('[data-part="divider"]')).toHaveCount(0);
  });

  test('locale=zh-cn 输出中文星期与月日', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'time', locale: 'zh-cn' });

    await expect(page.locator('[data-part="weekday"]')).toHaveText(/^星期[日一二三四五六]$/);
    await expect(page.locator('[data-part="monthDay"]')).toHaveText(/^\d{1,2}月\d{1,2}日$/);
  });

  test('weekdayFormat / dateFormat 按 token 展开', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, {
      c: 'time',
      weekdayFormat: 'ddd',
      dateFormat: 'YYYY/MM/DD',
    });

    await expect(page.locator('[data-part="weekday"]')).toHaveText(/^[A-Z][a-z]{2}$/);
    await expect(page.locator('[data-part="monthDay"]')).toHaveText(/^\d{4}\/\d{2}\/\d{2}$/);
  });

  test('game 变体是竖排结构：clock + divider + gameDate', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'time', variant: 'game' });

    expect(await classOf(page, '[data-part="root"]')).toBe('animal-time animal-time--game');
    await expect(page.locator('[data-part="clock"]')).toHaveText(/^\d{2}:\d{2}$/);
    await expect(page.locator('[data-part="divider"]')).toHaveCount(1);
    await expect(page.locator('[data-part="divider"]')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('[data-part="gameDate"]')).toHaveCount(1);
    await expect(page.locator('[data-part="gameMonthDay"]')).toHaveText(
      /^[A-Z][a-z]{2} \d{1,2}$/,
    );
    await expect(page.locator('[data-part="gameWeekday"]')).toHaveText(/^[A-Z][a-z]+$/);
    await expect(page.locator('[data-part="date"]')).toHaveCount(0);
  });

  test('game 变体同样接受 locale 与格式 token', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, {
      c: 'time',
      variant: 'game',
      locale: 'zh-cn',
      weekdayFormat: 'ddd',
      dateFormat: 'YYYY/MM/DD',
    });

    await expect(page.locator('[data-part="gameMonthDay"]')).toHaveText(/^\d{4}\/\d{2}\/\d{2}$/);
    await expect(page.locator('[data-part="gameWeekday"]')).toHaveText(/^周[日一二三四五六]$/);
  });
});

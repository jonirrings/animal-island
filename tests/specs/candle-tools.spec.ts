import { expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * K 线工具（成交量 / MA5 / 划线）的跨框架契约。
 *
 * 三个工具在 core 里算几何、在四个框架里各自渲染，最容易出现「某个框架少画
 * 一条线」的漂移 —— 所以三个都按数量断言，而不是「元素存在就行」。
 */
test.describe('Chart · K 线工具', () => {
  test('工具条与三个开关在四框架都可用', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'candle' });

    await expect(page.locator('[data-part="candle-toolbar"]')).toHaveCount(1);
    await expect(page.locator('[data-feature]')).toHaveCount(3);
    // 默认一个工具都不开：纯 K 线才是默认观感。
    await expect(page.locator('[data-feature][aria-pressed="true"]')).toHaveCount(0);
  });

  test('成交量副图、MA5 与划线都按数据渲染', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'candle', candle: 'advanced' });

    // 成交量柱带 fill-opacity：与实心的 K 线实体区分开。
    await expect(page.locator('rect[fill-opacity="0.7"]')).toHaveCount(6);
    // 六根数据 → 两个 MA5 均值 → 一段折线。
    await expect(page.locator('path[stroke="#97703e"]')).toHaveCount(1);

    await page.getByRole('button', { name: '开始划线' }).click();
    const surface = page.locator('[data-part="drawing-surface"]');
    const box = (await surface.boundingBox())!;
    // 两次点击画一条：起点偏低、终点偏高。
    await page.mouse.click(box.x + box.width * 0.2, box.y + box.height * 0.7);
    await page.mouse.click(box.x + box.width * 0.8, box.y + box.height * 0.2);
    await expect(page.locator('[data-part="trend-line"]')).toHaveCount(1);
  });

  test('Escape 取消未完成的划线，不影响已画好的', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'candle', candle: 'drawing' });

    await page.getByRole('button', { name: '开始划线' }).click();
    const surface = page.locator('[data-part="drawing-surface"]');
    const box = (await surface.boundingBox())!;

    await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.6);
    await page.keyboard.press('Escape');
    // 起点被取消：再点一次只是重新定起点，不该立刻成线。
    await page.mouse.click(box.x + box.width * 0.7, box.y + box.height * 0.3);
    await expect(page.locator('[data-part="trend-line"]')).toHaveCount(0);
  });
});

import { expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Typewriter —— L1 headless 契约（tools/contracts/contracts/typewriter.ts）。
 *
 * 三条不可协商的行为：零包裹、autoPlay=false 直接全显且不触发 onDone、
 * 播放完成只触发一次 onDone。
 */

test.describe('Typewriter 契约', () => {
  test('autoPlay=false 直接显示全文', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'typewriter', noAutoPlay: '1', text: '打字机测试' });

    await expect(page.locator('.animal-fixture')).toHaveText('打字机测试');
  });

  test('autoPlay=false 不触发 onDone', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'typewriter', noAutoPlay: '1' });

    // 留出一帧以上的时间，确认不是延迟触发的
    await page.waitForTimeout(100);
    const done = await page.evaluate(() => (window as unknown as { __done?: number }).__done);
    expect(done).toBeUndefined();
  });

  test('不产生任何布局盒（零布局影响）', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'typewriter', noAutoPlay: '1', text: '零包裹' });

    // headless 的判定口径是「无布局盒」：Svelte 允许一个 display:contents 的宿主，
    // React/Vue/Solid 则完全没有元素节点（契约 typewriter.ts）。
    const boxes = await page.locator('.animal-fixture').evaluate((el) =>
      Array.from(el.children).map((child) => ({
        display: getComputedStyle(child).display,
        className: child.getAttribute('class') ?? '',
      })),
    );

    expect(boxes.filter((box) => box.display !== 'contents')).toEqual([]);
    expect(boxes.every((box) => !box.className.includes('animal-'))).toBe(true);
  });

  test('播放完成后显示全文，且 onDone 只触发一次', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'typewriter', speed: '2', text: '六个字' });

    await page.waitForFunction(() => (window as unknown as { __done?: number }).__done === 1);
    await expect(page.locator('.animal-fixture')).toHaveText('六个字');

    // 再等一会儿，确认没有重复触发
    await page.waitForTimeout(100);
    const done = await page.evaluate(() => (window as unknown as { __done?: number }).__done);
    expect(done).toBe(1);
  });
});

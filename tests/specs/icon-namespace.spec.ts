import { expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * 图标渲染的命名空间契约。
 *
 * 这一条不是样式偏好，而是「画不画得出来」：SVG 内部用 `createElement`
 * （而不是 `createElementNS`）建出来的 `path`/`circle` 属于 XHTML 命名空间，
 * 浏览器既不绘制、也没有 `getBBox`。而 DOM、`getComputedStyle` 里的 `fill`、
 * `stroke`、尺寸全都正常，所以只查属性是发现不了的。
 *
 * 2026-12-06 在 Svelte 上踩过：`<svelte:element this={tag}>` 对动态标签调用
 * `createElement`，Rate 的星星整片空白但测试全绿。
 */

test.describe('图标命名空间契约', () => {
  test('图标内部的图元都在 SVG 命名空间里', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    // Rate 的星形来自图标包（StarIcon），每个 item 里都有一份。
    await openFixture(page, fw, { c: 'rate', value: '3' });

    const svg = page.locator('[data-part="star"] svg').first();
    await expect(svg).toBeAttached();

    const offenders = await svg.evaluate((root) =>
      [...root.querySelectorAll('*')]
        .filter((el) => el.namespaceURI !== 'http://www.w3.org/2000/svg')
        .map((el) => `${el.tagName.toLowerCase()}@${el.namespaceURI}`),
    );

    expect(offenders).toEqual([]);
  });

  test('命名空间正确的图元能算出几何', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'rate', value: '3' });

    // XHTML 命名空间的元素没有 getBBox，这一句会直接抛错。
    const box = await page.locator('[data-part="star"] svg path').first().evaluate((path) => {
      const b = (path as SVGGraphicsElement).getBBox();
      return { width: b.width, height: b.height };
    });

    // 星形的 path 在 48×48 的 viewBox 里占 36×35；为 0 就说明没被当作图形。
    expect(box.width).toBeGreaterThan(30);
    expect(box.height).toBeGreaterThan(30);
  });
});

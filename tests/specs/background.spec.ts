import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Background —— L0 契约（tools/contracts/contracts/background.ts）。
 *
 * 两条要点：壁纸完全由 CSS 提供；两张场景图只输出 data-scene，不内联图片。
 */

test.describe('Background 契约', () => {
  test('默认类型是 default，类名带 --default', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'background' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-part', 'root');
    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-background animal-background--default',
    );
  });

  test('壁纸规则来自样式包（default / grid / sprinkles / dots-gray）', async ({
    page,
  }, testInfo) => {
    test.setTimeout(60_000);
    const fw = frameworkOf(testInfo);

    for (const type of ['default', 'grid', 'sprinkles', 'dots-gray']) {
      await openFixture(page, fw, { c: 'background', type });
      // 连续 goto 时旧的 class 仍满足 openFixture 的等待条件，先确认新 type 已挂载
      await expect(page.locator('[data-part="root"]')).toHaveClass(
        new RegExp(`animal-background--${type}\\b`),
      );

      // 断言样式表里存在该壁纸规则：CSS 按需编译，比读 computed style 更稳，
      // 也不会被「元素尚无布局」影响。
      await expect
        .poll(
          () =>
            page.evaluate((name) => {
              for (const sheet of Array.from(document.styleSheets)) {
                let rules: CSSRuleList;
                try {
                  rules = sheet.cssRules;
                } catch {
                  continue;
                }
                for (const rule of Array.from(rules)) {
                  if (rule.cssText.includes(`animal-background--${name}`)) return true;
                }
              }
              return false;
            }, type),
          { timeout: 30_000, message: `type=${type}` },
        )
        .toBe(true);
    }
  });

  test('场景图类型输出 data-scene，且不内联图片 URL', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'background', type: 'sweet-corner' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-scene', 'sweet-corner');
    // 变量未赋值时 background-image 为 none，不能出现 data: 或 .svg
    const background = await root.evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(background).toBe('none');
  });

  test('非场景图类型不输出 data-scene', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'background', type: 'grid' });

    await expect(page.locator('[data-part="root"]')).not.toHaveAttribute('data-scene', '');
  });

  test('children 渲染在 root 内', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'background', label: '背景内容' });

    await expect(page.locator('[data-part="root"]')).toHaveText('背景内容');
  });
});

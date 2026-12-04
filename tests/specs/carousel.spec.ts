import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Carousel —— L1 契约（tools/contracts/contracts/carousel.ts）。
 *
 * 夹具固定三张（第一张 / 第二张 / 第三张），切换索引写进 `window.__slide`。
 */
test.describe('Carousel 契约', () => {
  test('root 是 section，带完整轮播语义', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'carousel' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveCount(1);
    expect(await root.evaluate((element) => element.tagName)).toBe('SECTION');
    await expect(root).toHaveAttribute('role', 'region');
    await expect(root).toHaveAttribute('aria-roledescription', 'carousel');
    await expect(root).toHaveAttribute('aria-label', '轮播图');
    await expect(root).toHaveAttribute('tabindex', '0');
    expect(await classOf(page, '[data-part="root"]')).toBe('animal-carousel');
  });

  test('三张 slide 的语义与当前张标记', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'carousel' });

    const slides = page.locator('[data-part="slide"]');
    await expect(slides).toHaveCount(3);
    await expect(slides.nth(0)).toHaveAttribute('aria-label', '第 1 张，共 3 张');
    await expect(slides.nth(0)).toHaveAttribute('aria-roledescription', 'slide');
    await expect(slides.nth(0)).toHaveAttribute('aria-hidden', 'false');
    await expect(slides.nth(0)).toHaveAttribute('data-active', '');
    await expect(slides.nth(1)).toHaveAttribute('aria-hidden', 'true');
    await expect(slides.nth(1)).not.toHaveAttribute('data-active', /.*/);
  });

  test('点击下一张与圆点切换', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'carousel' });

    await page.locator('[data-part="next"]').click();
    await expect(page.locator('[data-part="slide"][data-active]')).toHaveAttribute(
      'aria-label',
      '第 2 张，共 3 张',
    );
    await expect(page.locator('[data-part="dot"][data-active]')).toHaveCount(1);

    await page.getByRole('button', { name: '转到第 3 张' }).click();
    await expect(page.locator('[data-part="slide"][data-active]')).toHaveAttribute(
      'aria-label',
      '第 3 张，共 3 张',
    );
    expect(
      await page.evaluate(() => (window as unknown as { __slide?: number }).__slide),
    ).toBe(2);
  });

  test('键盘方向键、Home 与 End 导航', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'carousel' });

    const root = page.locator('[data-part="root"]');
    await root.focus();

    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-part="slide"][data-active]')).toHaveAttribute(
      'aria-label',
      '第 2 张，共 3 张',
    );

    await page.keyboard.press('End');
    await expect(page.locator('[data-part="slide"][data-active]')).toHaveAttribute(
      'aria-label',
      '第 3 张，共 3 张',
    );

    await page.keyboard.press('Home');
    await expect(page.locator('[data-part="slide"][data-active]')).toHaveAttribute(
      'aria-label',
      '第 1 张，共 3 张',
    );
  });

  test('非循环模式在边界禁用箭头', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'carousel', noLoop: '1' });

    await expect(page.locator('[data-part="prev"]')).toBeDisabled();
    await expect(page.locator('[data-part="next"]')).toBeEnabled();

    await page.getByRole('button', { name: '转到第 3 张' }).click();
    await expect(page.locator('[data-part="next"]')).toBeDisabled();
  });

  test('可隐藏箭头与圆点', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'carousel', noArrows: '1', noDots: '1' });

    await expect(page.locator('[data-part="prev"]')).toHaveCount(0);
    await expect(page.locator('[data-part="next"]')).toHaveCount(0);
    await expect(page.locator('[data-part="dots"]')).toHaveCount(0);
  });

  test('autoplay 按间隔自动切换', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'carousel', autoplay: '1', interval: '1100' });

    await expect
      .poll(
        () => page.evaluate(() => (window as unknown as { __slide?: number }).__slide),
        { timeout: 6_000 },
      )
      .toBe(1);
    await expect(page.locator('[data-part="slide"][data-active]')).toHaveAttribute(
      'aria-label',
      '第 2 张，共 3 张',
    );
  });
});

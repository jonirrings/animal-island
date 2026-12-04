import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Image —— L1 契约（tools/contracts/contracts/image.ts）。
 *
 * 夹具默认用一段 data URI 的小 SVG，保证加载成功；预览打开后遮罩挂在 body 上。
 */
test.describe('Image 契约', () => {
  test('root 是 button，img 带 src / alt，加载完成后标记', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'image' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveCount(1);
    expect(await root.evaluate((element) => element.tagName)).toBe('BUTTON');
    await expect(root).toHaveAttribute('type', 'button');
    await expect(root).toHaveAttribute('data-previewable', '');
    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-image animal-image--default',
    );

    const img = page.locator('[data-part="img"]');
    await expect(img).toHaveAttribute('alt', '海滩');
    await expect(img).toHaveAttribute('src', /^data:image\/svg\+xml/);
    await expect(root).toHaveAttribute('data-loaded', '');
  });

  test('preview=false 时 root 是 span，没有按钮语义', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'image', noPreview: '1' });

    const root = page.locator('[data-part="root"]');
    expect(await root.evaluate((element) => element.tagName)).toBe('SPAN');
    await expect(root).not.toHaveAttribute('data-previewable', /.*/);
  });

  test('点击打开预览：对话框、关闭按钮、放大图与滚动锁', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'image' });

    await page.locator('[data-part="root"]').click();

    const mask = page.locator('[data-part="mask"]');
    await expect(mask).toHaveCount(1);
    await expect(mask).toHaveAttribute('data-open', '');
    await expect(page.locator('[data-part="dialog"]')).toHaveAttribute(
      'aria-label',
      '查看图片：海滩',
    );
    await expect(page.locator('[data-part="dialog"]')).toHaveAttribute('aria-modal', 'true');
    await expect(page.locator('[data-part="previewImg"]')).toHaveAttribute('src', /^data:image/);
    await expect(page.locator('[data-part="close"]')).toHaveAttribute('aria-label', '关闭预览');
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
    expect(
      await page.evaluate(() => document.activeElement?.getAttribute('data-part')),
    ).toBe('close');
  });

  test('Escape 关闭预览、解锁滚动并把焦点还给相框', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'image' });

    const root = page.locator('[data-part="root"]');
    await root.click();
    await expect(page.locator('[data-part="mask"]')).toHaveCount(1);

    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="mask"]')).toHaveCount(0);
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
    expect(
      await page.evaluate(() => document.activeElement?.getAttribute('data-part')),
    ).toBe('root');
  });

  test('点遮罩关闭，点对话框不关闭', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'image' });

    await page.locator('[data-part="root"]').click();
    await expect(page.locator('[data-part="mask"]')).toHaveCount(1);

    // 对话框的尺寸取决于放大图，图片未解码时 Playwright 的可见性检查会卡住；
    // 这里直接在页面里调用 click()，验的是「冒泡是否被对话框拦住」这一行为。
    await page.evaluate(() => {
      document.querySelector<HTMLElement>('[data-part="dialog"]')!.click();
    });
    await expect(page.locator('[data-part="mask"]')).toHaveCount(1);

    await page.locator('[data-part="mask"]').click({ position: { x: 8, y: 8 } });
    await expect(page.locator('[data-part="mask"]')).toHaveCount(0);
  });

  test('stamp 相框在右上角渲染年份', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'image', variant: 'stamp', stampYear: '2026' });

    expect(await classOf(page, '[data-part="root"]')).toBe('animal-image animal-image--stamp');
    await expect(page.locator('[data-part="stampYear"]')).toHaveText('2026');
  });

  test('color 只在 bordered 相框上成为修饰符类名', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'image', variant: 'bordered', color: 'app-teal' });

    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-image animal-image--bordered animal-image--app-teal',
    );
  });

  test('加载失败显示错误占位', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'image', src: '/missing-image-xyz.png' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-error', '', { timeout: 10_000 });
    expect(await root.evaluate((element) => element.tagName)).toBe('SPAN');
    await expect(root).toHaveAttribute('role', 'img');
    await expect(root).toHaveAttribute('aria-label', '海滩');
    await expect(page.locator('[data-part="errorText"]')).toHaveText('图片加载失败');
    await expect(page.locator('[data-part="errorIcon"]')).toHaveAttribute('aria-hidden', 'true');
  });
});

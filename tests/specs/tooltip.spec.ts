import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Tooltip —— L2 契约（tools/contracts/contracts/tooltip.ts）。
 *
 * 气泡是 CSS 定位，不做测量，因此这里不断言像素位置，只断言：
 * 类名、data-state、aria-hidden、aria-describedby 的联动，以及 island 的结构。
 */
test.describe('Tooltip 契约', () => {
  test('root 是 div，触发元素包在 trigger part 里', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tooltip' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveCount(1);
    expect(await root.evaluate((element) => element.tagName)).toBe('DIV');
    expect(await classOf(page, '[data-part="root"]')).toBe('animal-tooltip');

    const trigger = page.locator('[data-part="trigger"]');
    await expect(trigger).toHaveCount(1);
    expect(await classOf(page, '[data-part="trigger"]')).toBe('animal-tooltip__trigger');
    await expect(trigger.locator('button')).toHaveText('触发');
  });

  test('初始为 closed，气泡对读屏隐藏且没有 aria-describedby', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tooltip' });

    const bubble = page.locator('[data-part="bubble"]');
    await expect(bubble).toHaveAttribute('data-state', 'closed');
    await expect(bubble).toHaveAttribute('aria-hidden', 'true');
    await expect(bubble).toHaveAttribute('role', 'tooltip');
    await expect(page.locator('[data-part="trigger"]')).not.toHaveAttribute(
      'aria-describedby',
      /.*/,
    );
    await expect(page.locator('[data-part="content"]')).toHaveText('提示内容');
  });

  test('hover 显示气泡，aria-describedby 指向气泡 id', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tooltip' });

    await page.locator('[data-part="trigger"]').hover();

    const bubble = page.locator('[data-part="bubble"]');
    await expect(bubble).toHaveAttribute('data-state', 'open');
    await expect(bubble).toHaveAttribute('aria-hidden', 'false');

    const bubbleId = await bubble.getAttribute('id');
    expect(bubbleId).toMatch(/^animal-tooltip-/);
    await expect(page.locator('[data-part="trigger"]')).toHaveAttribute(
      'aria-describedby',
      bubbleId!,
    );
  });

  test('鼠标移开后延迟关闭（100ms 的防抖）', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tooltip' });

    const trigger = page.locator('[data-part="trigger"]');
    await trigger.hover();
    await expect(page.locator('[data-part="bubble"]')).toHaveAttribute('data-state', 'open');

    // 移开但停在页面空白处，避免再次命中外层元素。
    await page.mouse.move(5, 5);
    await expect(page.locator('[data-part="bubble"]')).toHaveAttribute('data-state', 'closed');
  });

  test('trigger=click 每次点击切换', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tooltip', trigger: 'click' });

    const trigger = page.locator('[data-part="trigger"]');
    const bubble = page.locator('[data-part="bubble"]');

    await trigger.click();
    await expect(bubble).toHaveAttribute('data-state', 'open');

    await trigger.click();
    await expect(bubble).toHaveAttribute('data-state', 'closed');
  });

  test('trigger=focus 在聚焦时显示', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tooltip', trigger: 'focus' });

    await page.locator('[data-part="trigger"] button').focus();
    await expect(page.locator('[data-part="bubble"]')).toHaveAttribute('data-state', 'open');
  });

  test('placement 决定气泡的修饰符类名', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tooltip', placement: 'bottom-start' });

    expect(await classOf(page, '[data-part="bubble"]')).toBe(
      'animal-tooltip__bubble animal-tooltip__bubble--bottom-start animal-tooltip__bubble--bordered',
    );
  });

  test('bordered=0 换成 borderless 修饰符', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tooltip', noBorder: '1' });

    const className = await classOf(page, '[data-part="bubble"]');
    expect(className).toContain('animal-tooltip__bubble--borderless');
    expect(className).not.toContain('animal-tooltip__bubble--bordered');
  });

  test('island 变体：有机轮廓 SVG 与自己的 clipPath id', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tooltip', variant: 'island' });

    const bubble = page.locator('[data-part="bubble"]');
    expect(await classOf(page, '[data-part="bubble"]')).toContain(
      'animal-tooltip__bubble--island',
    );
    await expect(page.locator('[data-part="islandBody"]')).toHaveCount(1);
    await expect(page.locator('[data-part="islandSvg"] clipPath')).toHaveCount(1);
    // clipPath 里本身有一条路径，描边是另一条；这里只数描边那条。
    await expect(page.locator('[data-part="islandSvg"] path[stroke]')).toHaveCount(1);

    const clipId = await page.locator('[data-part="islandSvg"] clipPath').getAttribute('id');
    expect(clipId).toMatch(/^animal-tooltip-clip-/);

    const clipPath = await page
      .locator('[data-part="islandContent"]')
      .evaluate((element) => getComputedStyle(element).clipPath);
    expect(clipPath).toContain(clipId!);
  });

  test('island + borderless 不画描边路径', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'tooltip', variant: 'island', noBorder: '1' });

    await expect(page.locator('[data-part="islandSvg"] clipPath')).toHaveCount(1);
    await expect(page.locator('[data-part="islandSvg"] path[stroke]')).toHaveCount(0);
  });
});

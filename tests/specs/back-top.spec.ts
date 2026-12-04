import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * BackTop —— L1 契约（tools/contracts/contracts/back-top.ts）。
 *
 * 与其余组件不同，本组件依赖真实滚动位置。夹具给了一个 160px 高的可滚容器
 * 并把 `target` 指向它，因此断言可以真的滚一下再看 data-visible。
 */

/**
 * 滚动夹具里的容器到指定位置。
 *
 * 赋值 scrollTop 会异步派发 scroll 事件，因此调用方用带重试的 toHaveAttribute
 * 等状态落定，这里不再加固定等待。
 */
async function scrollFixture(page: import('@playwright/test').Page, top: number) {
  await page.evaluate((value) => {
    const scroller = document.querySelector<HTMLElement>('[data-testid="scroller"]');
    if (scroller) scroller.scrollTop = value;
  }, top);
}

test.describe('BackTop 契约', () => {
  test('root 是原生 button，类名与契约一致', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'back-top' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-part', 'root');
    expect(await root.evaluate((element) => element.tagName)).toBe('BUTTON');
    await expect(root).toHaveAttribute('type', 'button');
    expect(await classOf(page, '[data-part="root"]')).toBe('animal-back-top');
  });

  test('初始不带 data-visible，aria-label 默认「返回顶部」', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'back-top' });

    const root = page.locator('[data-part="root"]');
    await expect(root).not.toHaveAttribute('data-visible', /.*/);
    await expect(root).toHaveAttribute('aria-label', '返回顶部');
  });

  test('图标 part 的类名与 aria-hidden', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'back-top' });

    const icon = page.locator('[data-part="icon"]');
    await expect(icon).toHaveCount(1);
    expect(await classOf(page, '[data-part="icon"]')).toBe('animal-back-top__icon');
    await expect(icon).toHaveAttribute('aria-hidden', 'true');
  });

  test('滚动超过 visibilityHeight 后出现，回落则消失', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'back-top', visibilityHeight: '100' });

    const root = page.locator('[data-part="root"]');
    await expect(root).not.toHaveAttribute('data-visible', /.*/);

    await scrollFixture(page, 200);
    await expect(root).toHaveAttribute('data-visible', '');

    await scrollFixture(page, 50);
    await expect(root).not.toHaveAttribute('data-visible', /.*/);
  });

  test('点击后滚动位置归零并回调 onClick', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'back-top', visibilityHeight: '100', duration: '0' });

    await scrollFixture(page, 300);
    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-visible', '');

    await root.click();

    await page.waitForFunction(
      () => (document.querySelector<HTMLElement>('[data-testid="scroller"]')?.scrollTop ?? -1) === 0,
    );
    expect(
      await page.evaluate(
        () => (window as unknown as { __backTopClicked?: number }).__backTopClicked,
      ),
    ).toBe(1);
  });

  test('回车与空格都能触发（原生 button 行为）', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'back-top', visibilityHeight: '100', duration: '0' });

    const root = page.locator('[data-part="root"]');

    // 必须先等 data-visible 落定再 focus：滚动事件由浏览器异步派发，
    // 按钮在 visible 之前是 display:none，focus 会静默失败、焦点留在 body，
    // 随后的 Enter 就打不到按钮了（表现为 waitForFunction 超时）。
    await scrollFixture(page, 300);
    await expect(root).toHaveAttribute('data-visible', '');
    await root.focus();

    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () => (document.querySelector<HTMLElement>('[data-testid="scroller"]')?.scrollTop ?? -1) === 0,
    );

    await scrollFixture(page, 300);
    await expect(root).toHaveAttribute('data-visible', '');
    await root.focus();
    await page.keyboard.press('Space');
    await page.waitForFunction(
      () => (document.querySelector<HTMLElement>('[data-testid="scroller"]')?.scrollTop ?? -1) === 0,
    );

    expect(
      await page.evaluate(
        () => (window as unknown as { __backTopClicked?: number }).__backTopClicked,
      ),
    ).toBe(2);
  });
});

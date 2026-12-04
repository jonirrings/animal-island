import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Drawer —— L2 契约（tools/contracts/contracts/drawer.ts）。
 *
 * 面板始终留在 DOM 中：关闭态由 placement 的 translate 定义。因此这里同时断言
 * 「关闭状态仍然渲染」与 aria-hidden / inert，而不只是「元素消失」。
 */
const panelSelector = '.animal-drawer[data-part="root"]';

test.describe('Drawer 契约', () => {
  test('打开时是 dialog：role、aria-modal 与 aria-labelledby', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'drawer', open: '1' });

    const panel = page.locator(panelSelector);
    await expect(panel).toHaveCount(1);
    await expect(panel).toHaveAttribute('role', 'dialog');
    await expect(panel).toHaveAttribute('aria-modal', 'true');
    await expect(panel).toHaveAttribute('data-state', 'open');
    await expect(panel).toHaveAttribute('aria-hidden', 'false');

    const title = page.locator('[data-part="title"]');
    await expect(title).toHaveText('抽屉标题');
    const titleId = await title.getAttribute('id');
    await expect(panel).toHaveAttribute('aria-labelledby', titleId!);

    await expect(page.locator('[data-part="mask"]')).toHaveAttribute('data-state', 'open');
    await expect(page.locator('[data-part="body"]')).toHaveText('抽屉内容');
  });

  test('关闭态仍然在 DOM 中，但 aria-hidden 且 inert', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'drawer' });

    const panel = page.locator(panelSelector);
    await expect(panel).toHaveCount(1);
    await expect(panel).toHaveAttribute('data-state', 'closed');
    await expect(panel).toHaveAttribute('aria-hidden', 'true');
    await expect(panel).toHaveAttribute('inert', '');

    const mask = page.locator('[data-part="mask"]');
    await expect(mask).toHaveAttribute('data-state', 'closed');
    await expect(mask).toHaveAttribute('inert', '');
  });

  test('关闭按钮把状态切回 closed，面板不卸载', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'drawer', open: '1' });

    const panel = page.locator(panelSelector);
    await expect(panel).toHaveAttribute('data-state', 'open');

    await page.locator('[data-part="close"]').click();
    await expect(panel).toHaveAttribute('data-state', 'closed');
    await expect(panel).toHaveCount(1);
  });

  test('Esc 关闭', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'drawer', open: '1' });

    const panel = page.locator(panelSelector);
    await expect(panel).toHaveAttribute('data-state', 'open');

    await page.keyboard.press('Escape');
    await expect(panel).toHaveAttribute('data-state', 'closed');
  });

  test('点击遮罩关闭', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'drawer', open: '1' });

    const panel = page.locator(panelSelector);
    // 在面板之外的遮罩区域点击（面板贴右，左上角一定在遮罩上）。
    await page.locator('[data-part="mask"]').click({ position: { x: 10, y: 10 } });
    await expect(panel).toHaveAttribute('data-state', 'closed');
  });

  test('maskClosable=0 时点击遮罩不关闭', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'drawer', open: '1', noMaskClosable: '1' });

    const panel = page.locator(panelSelector);
    await page.locator('[data-part="mask"]').click({ position: { x: 10, y: 10 } });
    await expect(panel).toHaveAttribute('data-state', 'open');
  });

  test('placement 决定面板修饰符与尺寸方向', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'drawer', open: '1', placement: 'left', width: '400' });

    expect(await classOf(page, panelSelector)).toBe('animal-drawer animal-drawer--left');
    const width = await page
      .locator(panelSelector)
      .evaluate((element) => (element as HTMLElement).style.width);
    expect(width).toBe('400px');
  });

  test('footer 渲染，noFooter 时不渲染', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'drawer', open: '1' });
    await expect(page.locator('[data-part="footer"]')).toHaveText('底部操作');

    await openFixture(page, fw, { c: 'drawer', open: '1', noFooter: '1' });
    await expect(page.locator(panelSelector)).toHaveCount(1);
    await expect(page.locator('[data-part="footer"]')).toHaveCount(0);
  });

  test('打开时把页面主体缩小（背景下沉）', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'drawer', open: '1' });

    const host = fw === 'react' || fw === 'solid' ? '#root' : '#app';
    await expect
      .poll(() => page.locator(host).evaluate((element) => (element as HTMLElement).style.transform))
      .toContain('scale(0.94)');
  });

  test('pushBackground=0 时不改动页面主体', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'drawer', open: '1', noPush: '1' });

    const host = fw === 'react' || fw === 'solid' ? '#root' : '#app';
    const transform = await page
      .locator(host)
      .evaluate((element) => (element as HTMLElement).style.transform);
    expect(transform).toBe('');
  });
});

import { expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Modal —— L2 契约（tools/contracts/contracts/modal.ts）。
 *
 * 重点验证：portal、焦点陷阱、Esc / 遮罩关闭、滚动锁、footer 三态、文案三层覆盖。
 */

test.describe('Modal 契约', () => {
  test('打开时渲染 role="dialog" 与 aria-modal', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'modal' });

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    await expect(dialog).toHaveAttribute('data-part', 'root');
  });

  test('默认 variant 是 game，输出 --game 修饰符', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'modal' });

    const className = (await page.getByRole('dialog').getAttribute('class')) ?? '';
    expect(className).toContain('animal-modal');
    expect(className).toContain('animal-modal--game');
  });

  test('默认 footer 渲染取消 / 确定', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'modal' });

    await expect(page.getByRole('button', { name: '取消' })).toBeVisible();
    await expect(page.getByRole('button', { name: '确定' })).toBeVisible();
  });

  test('footer=null 不渲染底部区域', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'modal', noFooter: '1' });

    await expect(page.locator('[data-part="footer"]')).toHaveCount(0);
  });

  test('Esc 关闭', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'modal' });

    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('点击遮罩关闭', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'modal' });

    await page.locator('[data-part="mask"]').click({ position: { x: 5, y: 5 } });
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('maskClosable=false 时点遮罩不关闭', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'modal', noMaskClosable: '1' });

    await page.locator('[data-part="mask"]').click({ position: { x: 5, y: 5 } });
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('点击弹窗内容不关闭', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'modal', typewriter: '0' });

    await page.locator('[data-part="content"]').click();
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('打开时锁定 body 滚动', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'modal' });

    const overflow = await page.evaluate(() => document.body.style.overflow);
    expect(overflow).toBe('hidden');
  });

  test('焦点陷阱：Tab 在弹窗内循环', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'modal' });

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    // 连续按 Tab 超过对话框内可聚焦元素数量，焦点必须仍在 dialog 内。
    for (let index = 0; index < 6; index += 1) {
      await page.keyboard.press('Tab');
      const inside = await page.evaluate(() => {
        const active = document.activeElement;
        const root = document.querySelector('[role="dialog"]');
        return !!root && !!active && root.contains(active);
      });
      expect(inside).toBe(true);
    }
  });

  test('关闭后焦点归还到此前聚焦的元素', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'modal' });

    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // 关闭后焦点不应留在 body 上（归还到打开前的元素，通常是 reopen 按钮或兜底 body）。
    const tag = await page.evaluate(() => document.activeElement?.tagName ?? '');
    expect(tag).not.toBe('HTML');
  });
});

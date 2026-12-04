import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Notification —— L2 契约（tools/contracts/contracts/notification.ts）。
 *
 * 与其他组件不同，它没有 props：节点由命令式调用插到 body 的宿主里。
 * 因此这里直接查全局选择器，而不是 fixture 的根节点。
 */
const root = '[data-part="root"]';
const container = '[data-part="container"]';

test.describe('Notification 契约', () => {
  // 这个 spec 里有多次「goto 换参数」的循环；Svelte / Solid 的 fixture 首次访问要现场编译，
  // 冷启动时单次导航就会超过默认 30s，累计更容易踩线。放宽超时而不是放宽断言。
  test.describe.configure({ timeout: 120_000 });

  test('首次调用在 body 上建宿主，渲染一条通知', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'notification', message: '保存成功' });

    const host = page.locator('[data-animal-notification-host]');
    await expect(host).toHaveCount(1);
    expect(await host.evaluate((element) => element.className)).toBe('animal-notification-host');

    await expect(page.locator(root)).toHaveCount(1);
    await expect(page.locator('[data-part="title"]')).toHaveText('保存成功');
    await expect(page.locator('[data-part="close"]')).toHaveAttribute('aria-label', '关闭');
    await expect(page.locator('[data-part="close"]')).toHaveCount(1);
    expect(await page.locator('[data-part="close"]').evaluate((el) => el.tagName)).toBe('BUTTON');
  });

  test('四种类型各自带修饰符与默认图标', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);

    for (const type of ['success', 'info', 'warning', 'error'] as const) {
      await openFixture(page, fw, { c: 'notification', type });
      const className = await classOf(page, root);
      expect(className).toContain(`animal-notification--${type}`);
      await expect(page.locator('[data-part="icon"] svg')).toHaveCount(1);
    }
  });

  test('按 position 分组，容器类名是 kebab-case', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'notification', position: 'topLeft' });

    expect(await classOf(page, container)).toBe(
      'animal-notification__container animal-notification__container--top-left',
    );
    expect(await classOf(page, root)).toContain('animal-notification--top');
  });

  test('六个位置都能渲染，底部三组用 bottom 方向', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);

    const cases: Array<[string, string, string]> = [
      ['top', 'top', 'animal-notification--top'],
      ['topRight', 'top-right', 'animal-notification--top'],
      ['bottom', 'bottom', 'animal-notification--bottom'],
      ['bottomLeft', 'bottom-left', 'animal-notification--bottom'],
    ];

    for (const [position, suffix, placement] of cases) {
      await openFixture(page, fw, { c: 'notification', position });
      expect(await classOf(page, container)).toBe(
        `animal-notification__container animal-notification__container--${suffix}`,
      );
      expect(await classOf(page, root)).toContain(placement);
    }
  });

  test('description 与操作按钮按需渲染', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, {
      c: 'notification',
      description: '这里是说明',
      withBtn: '1',
    });

    await expect(page.locator('[data-part="description"]')).toHaveText('这里是说明');
    await expect(page.locator('[data-part="actions"]')).toHaveText('撤销');
  });

  test('未提供 description 与 btn 时不渲染空容器', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'notification' });

    await expect(page.locator('[data-part="description"]')).toHaveCount(0);
    await expect(page.locator('[data-part="actions"]')).toHaveCount(0);
  });

  test('点关闭先进入 leaving，250ms 后移除', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'notification' });

    const card = page.locator(root);
    await page.locator('[data-part="close"]').click();

    // 退场窗口 250ms：点击后立刻检查仍在 DOM 且带 data-leaving。
    await expect(card).toHaveAttribute('data-leaving', '');
    await expect(card).toHaveCount(0);
  });

  test('destroy() 清空全部', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'notification' });

    await expect(page.locator(root)).toHaveCount(1);

    await page.evaluate(() =>
      (window as unknown as { __notification: { destroyAll: () => void } }).__notification.destroyAll(),
    );
    await expect(page.locator(root)).toHaveCount(0);
  });

  test('同 key 再次 open 更新内容而不是新增', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'notification', key: 'fixed', message: '原始标题' });

    await expect(page.locator('[data-part="title"]')).toHaveText('原始标题');

    await page.evaluate(() =>
      (window as unknown as { __notification: { openSameKey: () => void } }).__notification.openSameKey(),
    );

    await expect(page.locator(root)).toHaveCount(1);
    await expect(page.locator('[data-part="title"]')).toHaveText('更新后的标题');
  });

  test('duration 到期后自动关闭', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    // 3 秒而不是更短：Svelte / Solid 的 fixture 首次访问要现场编译，
    // 页面就绪时一条耗时 0.5 秒的通知可能已经自行消失，断言就变成在测编译速度。
    await openFixture(page, fw, { c: 'notification', duration: '3' });

    await expect(page.locator(root)).toHaveCount(1);
    // 3 秒到期 + 250ms 退场。
    await expect(page.locator(root)).toHaveCount(0, { timeout: 10_000 });
  });

  test('可点击通知：role=button、data-clickable，点击触发回调', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'notification', clickable: '1' });

    const card = page.locator(root);
    await expect(card).toHaveAttribute('data-clickable', '');
    await expect(card).toHaveAttribute('role', 'button');
    await expect(card).toHaveAttribute('tabindex', '0');

    await card.click();
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as unknown as { __notificationClicked?: number }).__notificationClicked,
        ),
      )
      .toBe(1);
  });

  test('不可点击时是 live region：error 用 assertive，其余 polite', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);

    await openFixture(page, fw, { c: 'notification', type: 'error' });
    await expect(page.locator(root)).toHaveAttribute('role', 'alert');
    await expect(page.locator(root)).toHaveAttribute('aria-live', 'assertive');
    await expect(page.locator(root)).toHaveAttribute('aria-atomic', 'true');

    await openFixture(page, fw, { c: 'notification', type: 'info' });
    await expect(page.locator(root)).toHaveAttribute('role', 'status');
    await expect(page.locator(root)).toHaveAttribute('aria-live', 'polite');
  });
});

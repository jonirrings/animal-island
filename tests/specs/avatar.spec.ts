import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

// Svelte / Solid 的 fixture 首次访问要现场编译，冷启动可能超过默认 30s 导航超时。
test.beforeEach(async ({ page }) => {
  page.setDefaultNavigationTimeout(90_000);
});

/**
 * Avatar / AvatarGroup —— L1 契约（tools/contracts/contracts/avatar.ts）。
 *
 * 三种形态的优先级（图片 → 图标 → 文字）与折叠计数是必须逐字一致的行为。
 */
test.describe('Avatar 契约', () => {
  test('根元素类名与 data-part', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'avatar' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('data-part', 'root');
    expect(await classOf(page, '[data-part="root"]')).toBe('animal-avatar');
  });

  test('shape=square 输出修饰符', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'avatar', shape: 'square' });

    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-avatar animal-avatar--shape-square',
    );
  });

  test('预设尺寸写在内联样式里', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'avatar', size: 'large' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveCSS('width', '48px');
    await expect(root).toHaveCSS('height', '48px');
  });

  test('文字头像不带 role=img，且显示文本', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'avatar', label: 'AB' });

    const root = page.locator('[data-part="root"]');
    await expect(root).not.toHaveAttribute('role', 'img');
    await expect(page.locator('[data-part="string"]')).toHaveText('AB');
  });

  test('纯图标头像带 role=img 与 aria-label', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'avatar', noText: '1' });

    const root = page.locator('[data-part="root"]');
    await expect(root).toHaveAttribute('role', 'img');
    await expect(root).toHaveAttribute('aria-label', 'avatar');
    await expect(root).toHaveAttribute('data-placeholder', '');
  });

  test('有图时渲染 img 与 alt，且不再有占位标记', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    // 用 data URI 保证加载成功，避免依赖网络或本地资源
    const src = 'data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2710%27 height=%2710%27%3E%3Crect width=%2710%27 height=%2710%27 fill=%27%2319c8b9%27/%3E%3C/svg%3E';
    await openFixture(page, fw, { c: 'avatar', src, alt: '头像' });

    const img = page.locator('[data-part="img"]');
    await expect(img).toHaveCount(1);
    await expect(img).toHaveAttribute('alt', '头像');
    await expect(page.locator('[data-part="root"]')).not.toHaveAttribute('data-placeholder', '');
  });

  test('图片加载失败回退到占位内容', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'avatar', src: '/does-not-exist.svg', label: 'FB' });

    // 加载失败后 img 被移除，回退到 string
    await expect(page.locator('[data-part="img"]')).toHaveCount(0);
    await expect(page.locator('[data-part="string"]')).toHaveText('FB');
  });

  test('icon 优先于文字', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'avatar', icon: '1', label: 'TEXT' });

    await expect(page.locator('[data-part="string"]')).toHaveText('ICON');
  });

  test('AvatarGroup 折叠为 +N', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'avatar-group', maxCount: '2' });

    const more = page.locator('[data-part="more"]');
    await expect(more).toHaveCount(1);
    await expect(more).toHaveText('+1');
    expect(await classOf(page, '[data-part="more"]')).toBe('animal-avatar-group__more');
  });

  test('AvatarGroup 未超时不渲染 more', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'avatar-group', maxCount: '5' });

    await expect(page.locator('[data-part="more"]')).toHaveCount(0);
  });

  test('不引样式时裸 DOM 仍可读', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'avatar', label: '裸头像', nostyles: '1' });

    await expect(page.locator('[data-part="string"]')).toHaveText('裸头像');
  });
});

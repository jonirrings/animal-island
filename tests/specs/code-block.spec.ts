import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * CodeBlock —— L1 契约（tools/contracts/contracts/code-block.ts）。
 *
 * 着色在 core 里完成，四框架只做渲染；复制状态走 data-copy-state，
 * 语言走 data-language，文案来自 messages。
 */

test.describe('CodeBlock 契约', () => {
  test('root / pre / copy 三个 part 的类名固定', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'code-block', code: '<Button>Hi</Button>' });

    expect(await classOf(page, '[data-part="root"]')).toBe('animal-code-block');
    expect(await classOf(page, '[data-part="pre"]')).toBe('animal-code-block__pre');
    expect(await classOf(page, '[data-part="copy"]')).toBe('animal-code-block__copy');
  });

  test('初始 data-copy-state 为 idle，按钮文案与无障碍名来自 messages', async ({
    page,
  }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'code-block', code: 'const a = 1;' });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-copy-state', 'idle');
    const copy = page.locator('[data-part="copy"]');
    await expect(copy).toHaveText('复制');
    await expect(copy).toHaveAttribute('aria-label', '复制代码');
  });

  test('copyable=false 不渲染 copy part，root 仍带 data-copy-state', async ({
    page,
  }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'code-block', code: 'const a = 1;', noCopy: '1' });

    await expect(page.locator('[data-part="copy"]')).toHaveCount(0);
    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-copy-state', 'idle');
    await expect(page.locator('[data-part="root"]')).not.toHaveAttribute('data-copyable', /.*/);
  });

  test('copyable 默认在 root 上带 data-copyable', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'code-block', code: 'x' });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-copyable', '');
  });

  test('JSX 源码按 jsx 着色并切出 token', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'code-block', code: '<Button type="primary">Hi</Button>' });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-language', 'jsx');
    expect(await page.locator('[data-part="token"]').count()).toBeGreaterThan(0);
    expect(await classOf(page, '[data-part="token"]')).toBe('animal-code-block__token');
  });

  test('shell 源码按 shell 着色', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'code-block', code: 'pnpm install' });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-language', 'shell');
  });

  test('渲染文本与传入的 code 完全一致', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    const code = 'const a = 1;\n<Card color="app-teal">x</Card>';
    await openFixture(page, fw, { c: 'code-block', code });

    expect(await page.locator('[data-part="pre"]').innerText()).toBe(code);
  });

  test('点击复制后进入 copied 态，2 秒后回到 idle', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await openFixture(page, fw, { c: 'code-block', code: 'const a = 1;' });

    const root = page.locator('[data-part="root"]');
    const copy = page.locator('[data-part="copy"]');

    await copy.click();
    await expect(root).toHaveAttribute('data-copy-state', 'copied');
    await expect(copy).toHaveText('已复制');
    await expect(copy).toHaveAttribute('aria-label', '代码已复制');

    await expect(root).toHaveAttribute('data-copy-state', 'idle', { timeout: 4_000 });
  });
});

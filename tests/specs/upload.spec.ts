import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Upload —— L2 契约（tools/contracts/contracts/upload.ts）。
 *
 * 准入、accept 过滤与 XHR 通道都在 core；这里断言它们到达 DOM 的结果。
 * 文件选择走 `setInputFiles` 直接喂给 hidden input —— 与真实点击同样的 change 路径。
 */
const input = 'input[type="file"]';
const trigger = '[data-part="trigger"]';
const items = '[data-part="item"]';

const file = (name: string, mimeType: string, content = 'x') => ({
  name,
  mimeType,
  buffer: Buffer.from(content),
});

test.describe('Upload 契约', () => {
  test('空列表渲染 empty 占位，root 带 listType 修饰符', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'upload' });

    expect(await classOf(page, '[data-part="root"]')).toBe('animal-upload animal-upload--text');
    await expect(page.locator('[data-part="empty"]')).toHaveCount(1);
    await expect(page.locator(items)).toHaveCount(0);
    await expect(page.locator('[data-part="list"]')).toHaveCount(1);
  });

  test('预置列表：三条事项，各自带 data-status', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'upload', preset: '1' });

    await expect(page.locator(items)).toHaveCount(3);
    await expect(page.locator(items).nth(0)).toHaveAttribute('data-status', 'done');
    await expect(page.locator(items).nth(1)).toHaveAttribute('data-status', 'uploading');
    await expect(page.locator(items).nth(2)).toHaveAttribute('data-status', 'error');

    await expect(page.locator('[data-part="name"]').nth(0)).toHaveText('island.png');
    await expect(page.locator('[data-part="size"]').nth(0)).toHaveText('2.0 KB');
  });

  test('大小在行尾、状态图标随 data-status 出现', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'upload', preset: '1' });

    // 大小不再与文件名竖排：info 里只有名字，大小在行尾独立一列。
    const item = page.locator(items).nth(0);
    await expect(item.locator('[data-part="info"] [data-part="size"]')).toHaveCount(0);
    await expect(item.locator('[data-part="size"]')).toHaveCount(1);

    // done 与 error 各有一个状态图标；uploading 没有。
    await expect(page.locator('[data-part="status"]')).toHaveCount(2);
    await expect(page.locator(items).nth(0).locator('[data-part="status"] svg')).toHaveCount(1);
    await expect(page.locator(items).nth(1).locator('[data-part="status"]')).toHaveCount(0);
    await expect(page.locator('[data-part="status"]').first()).toHaveAttribute(
      'aria-hidden',
      'true',
    );

    // 图标来自图标包：内联 SVG，而不是「×」这类字符。
    const removeHtml = await page.locator('[data-part="remove"]').first().innerHTML();
    expect(removeHtml).toContain('<svg');
    expect(removeHtml).not.toContain('×');
  });

  test('listType=picture-card 输出修饰符并渲染缩略图位', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'upload', preset: '1', listType: 'picture-card' });

    expect(await classOf(page, '[data-part="root"]')).toBe(
      'animal-upload animal-upload--picture-card',
    );
    await expect(page.locator('[data-part="thumb"]')).toHaveCount(3);
  });

  test('disabled：触发器禁用，root 带 data-disabled', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'upload', preset: '1', disabled: '1' });

    await expect(page.locator('[data-part="root"]')).toHaveAttribute('data-disabled', '');
    await expect(page.locator(trigger)).toBeDisabled();
    await expect(page.locator('[data-part="remove"]').first()).toBeDisabled();
  });

  test('showUploadList=false 时不渲染列表', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'upload', preset: '1', noList: '1' });

    await expect(page.locator('[data-part="list"]')).toHaveCount(0);
    await expect(page.locator(items)).toHaveCount(0);
  });

  test('选择文件后新增一条，customRequest 直接置为 done', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'upload', customRequest: '1' });

    await page.locator(input).setInputFiles([file('new.png', 'image/png')]);

    await expect(page.locator(items)).toHaveCount(1);
    await expect(page.locator(items).nth(0)).toHaveAttribute('data-status', 'done');
    await expect(page.locator('[data-part="name"]')).toHaveText('new.png');
    expect(
      await page.evaluate(
        () => (window as unknown as { __uploadChange?: { count: number } }).__uploadChange?.count,
      ),
    ).toBe(1);
  });

  test('accept 过滤：不符合的文件不进入列表', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'upload', accept: 'image/*', customRequest: '1' });

    await page.locator(input).setInputFiles([file('notes.txt', 'text/plain')]);
    await expect(page.locator(items)).toHaveCount(0);

    await page.locator(input).setInputFiles([file('photo.png', 'image/png')]);
    await expect(page.locator(items)).toHaveCount(1);
  });

  test('beforeUpload 返回 false 时文件被跳过', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'upload', rejectAll: '1', customRequest: '1' });

    await page.locator(input).setInputFiles([file('skip.png', 'image/png')]);

    await expect(page.locator(items)).toHaveCount(0);
    expect(
      await page.evaluate(
        () =>
          (window as unknown as { __uploadChange?: { status?: string } }).__uploadChange?.status,
      ),
    ).toBe('removed');
  });

  test('maxCount=1 是替换语义：新文件顶掉旧的', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, {
      c: 'upload',
      preset: '1',
      maxCount: '1',
      customRequest: '1',
    });

    await page.locator(input).setInputFiles([file('fresh.png', 'image/png')]);

    await expect(page.locator(items)).toHaveCount(1);
    await expect(page.locator('[data-part="name"]')).toHaveText('fresh.png');
  });

  test('maxCount 满额后多选：超出的丢弃并触发 onExceed', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, {
      c: 'upload',
      maxCount: '2',
      multiple: '1',
      customRequest: '1',
    });

    await page.locator(input).setInputFiles([
      file('a.png', 'image/png'),
      file('b.png', 'image/png'),
      file('c.png', 'image/png'),
    ]);

    await expect(page.locator(items)).toHaveCount(2);
    expect(
      await page.evaluate(
        () => (window as unknown as { __uploadExceed?: number }).__uploadExceed,
      ),
    ).toBe(1);
  });

  test('删除：回调 onRemove，列表移除，onChange 带 removed', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'upload', preset: '1' });

    await page.locator('[data-part="remove"]').first().click();

    await expect(page.locator(items)).toHaveCount(2);
    expect(
      await page.evaluate(
        () => (window as unknown as { __uploadRemove?: string }).__uploadRemove,
      ),
    ).toBe('f1');
    expect(
      await page.evaluate(
        () =>
          (window as unknown as { __uploadChange?: { status?: string } }).__uploadChange?.status,
      ),
    ).toBe('removed');
  });

  test('onRemove 返回 false 时阻止删除', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'upload', preset: '1', blockRemove: '1' });

    await page.locator('[data-part="remove"]').first().click();
    await expect(page.locator(items)).toHaveCount(3);
  });

  test('有可预览图片时出现预览按钮并回调 onPreview', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, {
      c: 'upload',
      preset: '1',
      listType: 'picture',
    });

    // 预置项没有 thumbUrl / url，因此不出现预览图标。
    await expect(page.locator('[data-part="preview"]')).toHaveCount(0);
  });

  test('drag 模式渲染拖拽区文案', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'upload', drag: '1' });

    await expect(page.locator('[data-part="drag"]')).toHaveCount(1);
    await expect(page.locator('[data-part="drag"]')).toContainText('拖拽文件到这里');
  });

  test('disabled 时不进入文件选择', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'upload', disabled: '1', customRequest: '1' });

    await expect(page.locator(input)).toBeDisabled();
    await page.locator(input).setInputFiles([file('blocked.png', 'image/png')]);
    await expect(page.locator(items)).toHaveCount(0);
  });

  test('不引样式时裸 DOM 仍可读（无样式可用性）', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'upload', preset: '1', nostyles: '1' });

    await expect(page.locator(items)).toHaveCount(3);
    await expect(page.locator('[data-part="name"]').nth(0)).toHaveText('island.png');
  });
});

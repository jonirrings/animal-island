import { classOf, expect, frameworkOf, openFixture, test } from './helpers.js';

/**
 * Chart —— L2 契约（tools/contracts/contracts/chart.ts）。
 *
 * 几何在 core，这里断言它到达 SVG 的结果：图形个数、类名、data-*、
 * 提示内容、图例联动与键盘焦点。夹具固定 width=420，避免依赖 ResizeObserver 时序。
 */
const marks = 'g[data-mark]';
const part = (name: string) => `[data-part="${name}"]`;

/** 取某个图形的数值标签，用来判断「这根柱子代表多少」。 */
const markLabel = (page: import('@playwright/test').Page, index: number) =>
  page.locator(marks).nth(index).getAttribute('aria-label');

test.describe('Chart 契约', () => {
  test('root 带类型修饰符、标题与说明', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart' });

    expect(await classOf(page, '.animal-chart')).toBe('animal-chart animal-chart--column');
    await expect(page.locator('.animal-chart')).toHaveAttribute('role', 'figure');
    await expect(page.locator(part('title'))).toHaveText('月度统计');
    await expect(page.locator(part('description'))).toHaveText('按月的访问与下单');
  });

  test('column：三个图形，数值大的更高', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart' });

    await expect(page.locator(marks)).toHaveCount(3);
    await expect(page.locator(`${marks} rect`)).toHaveCount(3);

    const heights = await page
      .locator(`${marks} rect`)
      .evaluateAll((nodes) => nodes.map((node) => Number(node.getAttribute('height'))));
    expect(heights[0]).toBeLessThan(heights[1]);
    expect(heights[1]).toBeLessThan(heights[2]);
  });

  test('图形的无障碍名给出系列、分类与数值', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart' });

    expect(await markLabel(page, 0)).toBe('访问量 一月 10');
    expect(await markLabel(page, 2)).toBe('访问量 三月 30');
    await expect(page.locator(marks).first()).toHaveAttribute('role', 'img');
    await expect(page.locator(marks).first()).toHaveAttribute('tabindex', '0');
  });

  test('bar：plot 带 data-horizontal', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'bar' });

    await expect(page.locator(part('plot'))).toHaveAttribute('data-horizontal', '');
    await expect(page.locator(marks)).toHaveCount(3);
  });

  test('line：整条路径 + 逐点圆点', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'line' });

    await expect(page.locator(`${marks} circle`)).toHaveCount(3);
    const paths = await page.locator('svg path').count();
    expect(paths).toBeGreaterThan(0);
  });

  test('area：多一条带透明度的闭合路径', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'area' });

    const faded = await page
      .locator('svg path')
      .evaluateAll((nodes) =>
        nodes.filter((node) => node.getAttribute('fill-opacity') === '0.18').length,
      );
    expect(faded).toBe(1);
  });

  test('pie：每个数据项一个扇区，图例按数据项', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'pie', preset: 'pie' });

    await expect(page.locator(marks)).toHaveCount(3);
    await expect(page.locator(`${marks} path`)).toHaveCount(3);
    const legend = await page.locator(part('legend-item')).allTextContents();
    expect(legend).toEqual(['苹果', '梨', '桃']);
  });

  test('showAxes=false 时没有网格与轴标签', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', noAxes: '1' });

    await expect(page.locator(part('background'))).toHaveCount(0);
    await expect(page.locator(part('axis-label'))).toHaveCount(0);
    // 图形仍在
    await expect(page.locator(marks)).toHaveCount(3);
  });

  test('showLabels 在图形上标数值', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', labels: '1' });

    await expect(page.locator(part('value-label'))).toHaveCount(3);
    await expect(page.locator(part('value-label')).first()).toHaveText('10');
  });

  test('悬停显示提示：axis 聚合同分类的全部系列', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', preset: 'multi' });

    await page.locator(marks).first().hover();

    await expect(page.locator(part('tooltip'))).toHaveCount(1);
    await expect(page.locator(part('tooltip-title'))).toHaveText('一月');
    await expect(page.locator(part('tooltip-item'))).toHaveCount(2);
    await expect(page.locator(part('crosshair'))).toHaveCount(1);

    // 移开指针提示消失
    await page.mouse.move(5, 5);
    await expect(page.locator(part('tooltip'))).toHaveCount(0);
  });

  test('tooltip=false 时不显示提示', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', noTooltip: '1' });

    await page.locator(marks).first().hover();
    await expect(page.locator(part('tooltip'))).toHaveCount(0);
  });

  test('点击图形锁定读数，再次点击解除', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart' });

    await page.locator(marks).nth(1).click();
    await expect(page.locator(marks).nth(1)).toHaveAttribute('data-selected', '');
    await expect(page.locator(part('clicked'))).toHaveText('二月:20');

    // 锁定后移开指针，提示仍在
    await page.mouse.move(5, 5);
    await expect(page.locator(part('tooltip'))).toHaveCount(1);

    await page.locator(marks).nth(1).click();
    await expect(page.locator(marks).nth(1)).not.toHaveAttribute('data-selected', '');
  });

  test('图例点击隐藏该系列，再点恢复', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', preset: 'multi' });

    await expect(page.locator(marks)).toHaveCount(6);
    await page.locator(part('legend-item')).nth(1).click();

    await expect(page.locator(part('legend-item')).nth(1)).toHaveAttribute('data-hidden', '');
    await expect(page.locator(part('legend-item')).nth(1)).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator(marks)).toHaveCount(3);

    await page.locator(part('legend-item')).nth(1).click();
    await expect(page.locator(marks)).toHaveCount(6);
  });

  test('键盘：方向键移动焦点，Enter 锁定，Escape 解除', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart' });

    await page.locator(marks).first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator(marks).nth(1)).toBeFocused();

    await page.keyboard.press('End');
    await expect(page.locator(marks).nth(2)).toBeFocused();

    // 两端不循环
    await page.keyboard.press('ArrowRight');
    await expect(page.locator(marks).nth(2)).toBeFocused();

    await page.keyboard.press('Home');
    await expect(page.locator(marks).first()).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(page.locator(marks).first()).toHaveAttribute('data-selected', '');

    await page.keyboard.press('Escape');
    await expect(page.locator(marks).first()).not.toHaveAttribute('data-selected', '');
  });

  test('loading 覆盖空态', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', empty: '1', loading: '1' });

    await expect(page.locator(part('loading'))).toHaveText('加载中');
    await expect(page.locator(part('empty'))).toHaveCount(0);
    await expect(page.locator('.animal-chart')).toHaveAttribute('data-loading', '');
  });

  test('无数据时显示空态', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', empty: '1' });

    await expect(page.locator(part('empty'))).toHaveText('暂无数据');
    await expect(page.locator('.animal-chart')).toHaveAttribute('data-empty', '');
    await expect(page.locator(marks)).toHaveCount(0);
  });

  test('未知类型给出明确提示，不画错误的图', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', unsupported: '1' });

    await expect(page.locator(part('empty'))).toHaveText('该图表类型尚未移植：unknown');
    await expect(page.locator(marks)).toHaveCount(0);
    await expect(page.locator('svg')).toHaveCount(0);
  });

  test('装饰层是独立的 background 组，带语义 data-role', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart' });

    await expect(page.locator(part('background'))).toHaveCount(1);
    const gridLines = await page.locator('[data-role="grid"]').count();
    expect(gridLines).toBeGreaterThan(0);
    // 装饰线不进入无障碍树，也不该成为可聚焦图形
    await expect(page.locator(part('background'))).toHaveAttribute('aria-hidden', 'true');
  });

  test('stacked：同分类的两根柱子上下相接', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', preset: 'multi', stacked: '1' });

    // DOM 顺序是「系列优先」：A0 A1 A2 B0 B1 B2。
    // 同分类堆叠要看第一个与第三个（A0 与 B0）。
    const rects = page.locator(`${marks} rect`);
    const [first, second] = await rects.evaluateAll((nodes) =>
      [nodes[0], nodes[3]].map((node) => ({
        y: Number(node.getAttribute('y')),
        height: Number(node.getAttribute('height')),
      })),
    );

    // 第二个系列的下边界等于第一个系列的上边界
    expect(second.y + second.height).toBeCloseTo(first.y, 0);
  });

  test('smooth：折线路径含三次曲线命令', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'line', smooth: '1' });

    // 第一条 path 现在是背景网格线，折线在 layer 里；在所有路径里找曲线命令
    const ds = await page
      .locator('svg path')
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('d') ?? ''));
    expect(ds.some((d) => d.includes('C'))).toBe(true);
  });

  test('ring：环形扇区 + 中心合计', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'ring' });

    await expect(page.locator(marks)).toHaveCount(3);
    await expect(page.locator(part('background'))).toContainText('合计');
  });

  test('rose：等角扇区', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'rose' });

    await expect(page.locator(marks)).toHaveCount(3);
    await expect(page.locator(`${marks} path`)).toHaveCount(3);
  });

  test('radar：网格多边形 + 每系列一条闭合轮廓', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'radar' });

    // 4 个维度 × 2 个系列
    await expect(page.locator(marks)).toHaveCount(8);
    const polygons = await page.locator(`${part('background')} polygon`).count();
    expect(polygons).toBeGreaterThanOrEqual(4);
  });

  test('arcbar：每个系列一条弧，读数写在中心', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'arcbar' });

    await expect(page.locator(marks)).toHaveCount(2);
    await expect(page.locator(marks).first()).toContainText('75');
    await expect(page.locator(marks).nth(1)).toContainText('40');
  });

  test('gauge：只用第一个系列，带八段刻度', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'gauge' });

    await expect(page.locator(marks)).toHaveCount(1);
    await expect(page.locator(marks).first()).toContainText('75');
    const ticks = await page.locator('[data-role="axis"]').count();
    expect(ticks).toBe(9);
  });

  test('funnel：每个阶段一个梯形，顺序不重排', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'funnel' });

    await expect(page.locator(marks)).toHaveCount(3);
    await expect(page.locator(marks).first()).toContainText('曝光');
    await expect(page.locator(marks).last()).toContainText('下单');
  });

  test('word：每个词一个文本，字号随数值递减', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'word' });

    await expect(page.locator(marks)).toHaveCount(4);
    const sizes = await page
      .locator(`${marks} text`)
      .evaluateAll((nodes) => nodes.map((node) => Number(node.getAttribute('font-size'))));
    expect(sizes[0]).toBeGreaterThan(sizes[3]);
  });

  test('map：有数据的区域成为可聚焦图形', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'map' });

    await expect(page.locator(marks)).toHaveCount(2);
    expect(await markLabel(page, 0)).toContain('北岛');
  });

  test('candle：影线 + 实体，涨跌两色', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'candle' });

    await expect(page.locator(marks)).toHaveCount(3);
    await expect(page.locator(`${marks} rect`)).toHaveCount(3);

    const strokes = await page
      .locator(`${marks} path`)
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('stroke')));
    expect(new Set(strokes).size).toBe(2);
  });

  test('scatter：数值横轴按真实间距排布', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'scatter' });

    await expect(page.locator(marks)).toHaveCount(3);
    expect(await markLabel(page, 2)).toContain('c');
  });

  test('bubble：半径随权重增大', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'bubble' });

    const radii = await page
      .locator(`${marks} circle`)
      .evaluateAll((nodes) => nodes.map((node) => Number(node.getAttribute('r'))));
    expect(radii).toHaveLength(3);
    expect(radii[0]).toBeLessThan(radii[1]);
    expect(radii[1]).toBeLessThan(radii[2]);
  });

  test('time：数值横轴的折线', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'time' });

    await expect(page.locator(marks)).toHaveCount(3);
    const labels = await page.locator(`${part('axis-label')} text`).allTextContents();
    expect(labels.length).toBeGreaterThan(3);
  });

  test('mix：柱系列与线系列同时存在', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'mix' });

    await expect(page.locator(`${marks} rect`)).toHaveCount(3);
    await expect(page.locator(`${marks} circle`)).toHaveCount(3);
  });

  test('mount：每个点是闭合的钟形路径', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'mount' });

    await expect(page.locator(marks)).toHaveCount(3);
    const ds = await page
      .locator(`${marks} path`)
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('d') ?? ''));
    // 一个 mark 只有一条路径（钟形本身）
    expect(ds).toHaveLength(3);
    expect(ds.every((d) => d.endsWith('Z'))).toBe(true);
  });
});

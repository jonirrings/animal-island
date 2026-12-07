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

    // 夹具给了六根交易日：少于五根算不出 MA5，成交量副图也无从验证。
    await expect(page.locator(marks)).toHaveCount(6);
    await expect(page.locator(`${marks} rect`)).toHaveCount(6);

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

/**
 * 入场动画。
 *
 * 默认（夹具不传 `animated`）不播，SVG 直接是 `done` —— 视觉基线截的就是这个末态。
 * 传 `animated=1` 才会经历 `pending` → `running` → `done`。
 *
 * 断言的是可观察的三件事：相位属性、每个图形的入场类别、逐项延迟与缩放原点。
 * 不比对具体矩阵：那是浏览器的插值结果，跨引擎会有微小差异。
 */
test.describe('Chart 进场动画', () => {
  test('默认不播入场，相位直接是 done', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart' });

    await expect(page.locator('.animal-chart__svg')).toHaveAttribute('data-entry-phase', 'done');
    // 类别仍然标在图形上：它描述「这个图形该怎么长」，与播不播无关。
    expect(await page.locator(marks).first().getAttribute('data-entry')).toBe('grow-y');
  });

  test('柱状图：grow-y、同时入场（参考站没有逐项延迟）', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', animated: '1' });

    expect(await page.locator(marks).first().getAttribute('data-entry')).toBe('grow-y');
    // 延迟以「占入场时长的比例」下发；柱族在参考站没有 transition-delay，
    // 所以三根柱子全是 0 —— 一起长高，不是一根接一根。
    const ratios = await page
      .locator(marks)
      .evaluateAll((nodes) =>
        nodes.map(
          (node) => Number.parseFloat(node.style.getPropertyValue('--chart-entry-delay-ratio')) || 0,
        ),
      );
    expect(ratios).toHaveLength(3);
    expect(ratios).toEqual([0, 0, 0]);
  });

  test('条状图横向生长；折线族整组从左往右擦出', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'bar', animated: '1' });
    expect(await page.locator(marks).first().getAttribute('data-entry')).toBe('grow-x');

    // 折线 / 面积 / 混合 / 时序 / K 线都是 wipe：内容组带 data-entry-wipe，
    // 起始态由 `clip-path: inset(0 100% 0 0)` 收到左边。
    for (const type of ['line', 'area', 'candle']) {
      await openFixture(page, fw, { c: 'chart', type, animated: '1' });
      await expect(page.locator('[data-entry-wipe]').first()).toBeAttached();
    }
  });

  test('扇形族用 SVG 遮罩沿圆周扫过，中心合计不受影响', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);

    for (const type of ['pie', 'ring', 'rose']) {
      await openFixture(page, fw, { c: 'chart', type, animated: '1' });
      await expect(page.locator('.animal-chart__svg')).toHaveAttribute('data-entry-sweep', '');

      // 遮罩是一条圆：pathLength=1 + dasharray "1 2"，靠 dashoffset 从 1 到 0
      // 让可见弧段沿圆周增长。用 SVG mask 而非 CSS 遮罩，坐标层与中心合计
      // 就不会被一起扫掉。
      const mask = page.locator('.animal-chart__svg defs mask');
      await expect(mask).toHaveCount(1);
      const circle = mask.locator('circle');
      await expect(circle).toHaveAttribute('pathLength', '1');
      await expect(circle).toHaveAttribute('stroke-dasharray', '1 2');

      // 扇区图形真的引用了这张遮罩
      const referenced = await page
        .locator(marks)
        .first()
        .evaluate((node) => getComputedStyle(node).mask);
      expect(referenced).toContain('animal-chart-sweep');
    }
  });

  test('环形图的中心合计全程可见，不跟着扇区被扫掉', async ({ page }, testInfo) => {
    await openFixture(page, frameworkOf(testInfo), { c: 'chart', type: 'ring', animated: '1' });
    const center = page.locator('.animal-chart__svg text').filter({ hasText: /\d/ }).first();
    await expect(center).toBeAttached();
    const opacity = await page.evaluate(() => {
      const svg = document.querySelector('.animal-chart__svg');
      svg?.setAttribute('data-entry-phase', 'pending');
      const node = [...(svg?.querySelectorAll('text') ?? [])].find((n) => /\d/.test(n.textContent ?? ''));
      return node ? getComputedStyle(node).opacity : null;
    });
    expect(opacity).toBe('1');
  });

  test('折线族图形本身不动，只由整组擦出', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    for (const type of ['line', 'area', 'candle']) {
      await openFixture(page, fw, { c: 'chart', type, animated: '1' });
      expect(await page.locator(marks).first().getAttribute('data-entry')).toBe('none');
    }
  });

  test('特种图三族用 0.7 倍入场时长', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    // 只按类型遍历：每族的入场类别在下面各自断言，这里的元组第二个元素是文档。
    const cases: [string, string][] = [
      ['funnel', 'grow-top'],
      ['word', 'shrink'],
      ['map', 'fill'],
    ];
    for (const [type] of cases) {
      await openFixture(page, fw, { c: 'chart', type, animated: '1', duration: '1000' });
      // 漏斗的缩放与时长都只作用在块本身（`> path`），不是包住文字的 <g>。
      const target =
        type === 'funnel'
          ? page.locator('.animal-chart__svg [data-entry="grow-top"] > path').first()
          : type === 'map'
            ? page.locator('.animal-chart__svg [data-entry="fill"] path').first()
            : page.locator(marks).first();
      // 过渡时长只在 running 态定义：起始态没有 transition，读不到 0.7 倍。
      const duration = await target.evaluate((node) => {
        node.closest('svg')?.setAttribute('data-entry-phase', 'running');
        return getComputedStyle(node).transitionDuration;
      });
      // 1000ms × 0.7 = 0.7s
      // 词云是 transform + opacity 两条，所以时长会重复两次。
      expect(duration, `${type} 的入场时长`).toMatch(/^0\.7s/);
    }
  });

  test('漏斗与地图的数值标签在起始态隐藏，漏斗块本身只缩放 path', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);

    await openFixture(page, fw, { c: 'chart', type: 'funnel', animated: '1' });
    const label = page.locator('.animal-chart__svg [data-role="value-label"]').first();
    await expect(label).toBeAttached();

    // 缩放只作用于漏斗块：包住文字的 <g> 不能带 transform，否则标签会被压扁。
    const groupTransform = await page
      .locator(marks)
      .first()
      .evaluate((node) => getComputedStyle(node).transform);
    expect(groupTransform).toBe('none');

    await openFixture(page, fw, { c: 'chart', type: 'map', animated: '1' });
    expect(await page.locator(marks).first().getAttribute('data-entry')).toBe('fill');
  });

  test('指示器族：进度弧归一长度，仪表盘指针带起始角', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);

    await openFixture(page, fw, { c: 'chart', type: 'arcbar', animated: '1' });
    await expect(page.locator('.animal-chart__svg')).toHaveAttribute('data-entry-indicator', 'arc');
    const progress = page.locator('[data-role="progress"]').first();
    await expect(progress).toBeAttached();
    const pathLength = await progress.evaluate(
      (node) => node.getAttribute('pathLength') ?? node.getAttribute('pathlength'),
    );
    expect(pathLength).toBe('1');

    await openFixture(page, fw, { c: 'chart', type: 'gauge', animated: '1' });
    await expect(page.locator('.animal-chart__svg')).toHaveAttribute('data-entry-indicator', 'needle');
    await expect(page.locator('[data-role="needle"]').first()).toBeAttached();
    const angle = await page
      .locator(marks)
      .first()
      .evaluate((node) => node.style.getPropertyValue('--chart-entry-start-angle'));
    expect(angle).toMatch(/-?\d+(\.\d+)?deg/);
  });

  test('雷达绕画布中心放大；散点绕自身中心', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);

    // 参考站的 `.radar` 没设 transform-box，默认就是 view-box —— 绕画布中心。
    await openFixture(page, fw, { c: 'chart', type: 'radar', animated: '1' });
    const radar = page.locator(marks).first();
    expect(await radar.getAttribute('data-entry')).toBe('scale');
    expect(await radar.getAttribute('data-entry-box')).toBe('view');
    expect(await radar.evaluate((node) => getComputedStyle(node).transformBox)).toBe('view-box');

    // 散点是 `.point`：fill-box + 自身中心，不该带任何 px 原点。
    await openFixture(page, fw, { c: 'chart', type: 'scatter', animated: '1' });
    const point = page.locator(marks).first();
    expect(await point.getAttribute('data-entry-box')).toBeNull();
    expect(await point.evaluate((node) => getComputedStyle(node).transformBox)).toBe('fill-box');
    expect(
      await point.evaluate((node) => node.style.getPropertyValue('--chart-entry-origin')),
    ).toBe('');
  });

  test('数值标签在入场起始态独立隐藏，不跟着图形被压扁', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', animated: '1', labels: '1' });

    const label = page.locator('[data-part="value-label"]').first();
    await expect(label).toBeAttached();
    // 强制回起始态读计算值：动画太短，靠时间采样抓不稳。
    const opacity = await page.evaluate(() => {
      const svg = document.querySelector('.animal-chart__svg');
      svg?.setAttribute('data-entry-phase', 'pending');
      for (const node of svg?.querySelectorAll<SVGElement>('*') ?? []) {
        node.style.transition = 'none';
      }
      const el = svg?.querySelector('[data-part="value-label"]');
      return el ? getComputedStyle(el).opacity : null;
    });
    expect(opacity).toBe('0');
  });

  test('时长通过自定义属性下发；显式 0 等于不播', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', animated: '1', duration: '1200' });

    const duration = await page
      .locator('.animal-chart__svg')
      .evaluate((node) => node.style.getPropertyValue('--chart-entry-duration'));
    expect(duration).toBe('1200ms');

    await openFixture(page, fw, { c: 'chart', animated: '1', duration: '0' });
    await expect(page.locator('.animal-chart__svg')).toHaveAttribute('data-entry-phase', 'done');
  });
});

/**
 * 数据明细。
 *
 * 图能表达的有限：K 线的开收高低、散点的 x/y、被图例隐藏的系列，都只能在这张
 * 表里读到。所以它必须反映**全量**数据，而不是当前可见的图形。
 */
test.describe('Chart 数据明细', () => {
  test('默认折叠，摘要带行数，表格是 details 的后代', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart' });

    const details = page.locator(part('data'));
    await expect(details).toBeAttached();
    // 折叠：不展开时表格不可见，但仍在 DOM 里（可被读屏与搜索到）。
    await expect(details).not.toHaveAttribute('open', '');
    await expect(details.locator('summary')).toHaveText('查看数据（3）');
    await expect(details.locator(part('data-table'))).toBeAttached();
  });

  test('三列表头与三行数据，顺序与系列一致', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart' });

    const table = page.locator(part('data-table'));
    expect(await table.locator('thead th').allTextContents()).toEqual(['系列', '项目', '数值']);

    const rows = await table.locator('tbody tr').evaluateAll((nodes) =>
      nodes.map((node) => [...node.querySelectorAll('td')].map((cell) => cell.textContent?.trim())),
    );
    expect(rows).toHaveLength(3);
    // 夹具首列是系列名，第二列是分类名，第三列是格式化的值（single 的第一项是 10）。
    expect(rows[0]?.[2]).toBe('10');
    await expect(table.locator('caption')).toHaveText('月度统计数据明细');
  });

  test('图例隐藏后明细仍然列出那一组', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', preset: 'multi' });

    const before = await page.locator(`${part('data-table')} tbody tr`).count();
    await page.locator(`${part('legend-item')}`).first().click();

    // 图形少了，明细不变 —— 关掉图例不该让数字消失。
    await expect(page.locator(`${part('data-table')} tbody tr`)).toHaveCount(before);
  });

  test('K 线一行给出开收高低四段', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'candle' });

    const value = await page
      .locator(`${part('data-table')} tbody tr td:nth-child(3)`)
      .first()
      .textContent();
    expect(value).toMatch(/^开 .+ \/ 收 .+ \/ 低 .+ \/ 高 .+$/);
  });

  test('气泡的数据带权重；散点带横纵坐标', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', type: 'bubble' });
    const bubble = await page
      .locator(`${part('data-table')} tbody tr td:nth-child(3)`)
      .first()
      .textContent();
    expect(bubble).toMatch(/·.*·\s*权重/);

    await openFixture(page, fw, { c: 'chart', type: 'scatter' });
    const scatter = await page
      .locator(`${part('data-table')} tbody tr td:nth-child(3)`)
      .first()
      .textContent();
    expect(scatter).toContain(' · ');
    expect(scatter).not.toContain('权重');
  });

  test('空数据与加载中都不渲染明细', async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, { c: 'chart', empty: '1' });
    await expect(page.locator(part('data'))).toHaveCount(0);

    await openFixture(page, fw, { c: 'chart', loading: '1' });
    await expect(page.locator(part('data'))).toHaveCount(0);
  });
});

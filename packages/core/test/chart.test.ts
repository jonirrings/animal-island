import { describe, expect, it } from 'vite-plus/test';

import {
  CHART_ALL_TYPES,
  CHART_COLORS,
  SUPPORTED_CHART_TYPES,
  UNSUPPORTED_CHART_TYPES,
  arc,
  chartExtent,
  chartLegend,
  chartTicks,
  computeChartLayout,
  hitTestChart,
  hiddenIndexes,
  hiddenSeriesIndexes,
  linePath,
  normalizeChartData,
  percentOf,
  polar,
  relatedMarks,
  sector,
  shortLabel,
} from '../src/chart.js';
import { createChartEntry, staggerRatio } from '../src/chart-entry.js';

const series = (...data: (number | null)[]) => [{ name: '访问量', data }];
const format = (value: number) => String(value);

describe('CHART_COLORS', () => {
  it('八个颜色，互不重复', () => {
    expect(CHART_COLORS).toHaveLength(8);
    expect(new Set(CHART_COLORS).size).toBe(8);
  });

  it('全类型清单包含 19 种', () => {
    for (const type of ['column', 'bar', 'line', 'area', 'pie', 'radar', 'map'] as const) {
      expect(CHART_ALL_TYPES).toContain(type);
    }
    expect(CHART_ALL_TYPES).toHaveLength(19);
  });
});

describe('几何原语', () => {
  it('polar 以十二点方向为起点、顺时针为正', () => {
    // 0 弧度在正上方
    expect(polar(0, 0, 10, 0)).toEqual([0, -10]);
    // 四分之一圈在正右方
    const [x, y] = polar(0, 0, 10, Math.PI / 2);
    expect(x).toBeCloseTo(10);
    expect(y).toBeCloseTo(0);
  });

  it('arc 把整圆拆成两段半圆', () => {
    const path = arc(0, 0, 10, 0, Math.PI * 2);
    // 起点与终点相同，但中间有第二个 A 命令，所以不会退化成空路径
    expect(path.match(/A/g)).toHaveLength(2);
  });

  it('sector 内环为 0 时连到圆心', () => {
    const path = sector(50, 50, 40, 0, 0, Math.PI / 2);
    expect(path).toContain('L50,50');
    expect(path.endsWith('Z')).toBe(true);
  });

  it('sector 有内环时反向绕行', () => {
    const path = sector(50, 50, 40, 20, 0, Math.PI / 2);
    // 内环是逆时针（sweep=0）
    expect(path).toContain('A20,20 0 0 0');
  });

  it('linePath 直线用 L，平滑用 C', () => {
    const points: [number, number][] = [
      [0, 10],
      [10, 20],
    ];
    expect(linePath(points)).toBe('M0,10 L10,20');
    expect(linePath(points, true)).toContain('C5,10 5,20 10,20');
  });

  it('shortLabel 按字符截断并加省略号', () => {
    expect(shortLabel('abc', 5)).toBe('abc');
    expect(shortLabel('abcdefg', 3)).toBe('abc…');
    // 不拆开代理对
    expect(shortLabel('😀😀😀', 2)).toBe('😀😀…');
  });
});

describe('normalizeChartData', () => {
  it('过滤 null 与非有限数，不补零', () => {
    const points = normalizeChartData({ series: series(1, null, Number.NaN, 4) });
    expect(points.map((point) => point.value)).toEqual([1, 4]);
    // 原下标保留：缺测的槽位仍然存在
    expect(points.map((point) => point.dataIndex)).toEqual([0, 3]);
  });

  it('分类名优先取点自带的名字，其次 categories，最后是序号', () => {
    const points = normalizeChartData({
      series: [{ name: 'A', data: [{ name: '自定义', value: 1 }, { value: 2 }, { value: 3 }] }],
      categories: ['一月', '二月'],
    });
    expect(points.map((point) => point.name)).toEqual(['自定义', '二月', '3']);
  });

  it('配色按系列轮转，支持点级与系列级覆盖', () => {
    const points = normalizeChartData({
      series: [
        { name: 'A', data: [1, { value: 2, color: '#000' }] },
        { name: 'B', color: '#111', data: [3] },
      ],
    });
    expect(points[0].color).toBe(CHART_COLORS[0]);
    expect(points[1].color).toBe('#000');
    expect(points[2].color).toBe('#111');
  });

  it('饼图按数据项取色，并只保留第一个系列', () => {
    const points = normalizeChartData({
      type: 'pie',
      series: [
        { name: 'A', data: [1, 2] },
        { name: 'B', data: [3] },
      ],
    });
    expect(points).toHaveLength(2);
    expect(points.map((point) => point.color)).toEqual([CHART_COLORS[0], CHART_COLORS[1]]);
  });

  it('饼图丢弃负值', () => {
    const points = normalizeChartData({ type: 'pie', series: series(1, -2, 3) });
    expect(points.map((point) => point.value)).toEqual([1, 3]);
  });
});

describe('chartExtent / chartTicks', () => {
  it('默认包含零', () => {
    expect(chartExtent([3, 7])).toEqual([0, 7]);
    expect(chartExtent([-3, 7])).toEqual([-3, 7]);
  });

  it('includeZero=false 时从最小值起', () => {
    expect(chartExtent([3, 7], undefined, undefined, false)).toEqual([3, 7]);
  });

  it('全零数据扩展出非零跨度', () => {
    const [low, high] = chartExtent([0, 0]);
    expect(high).toBeGreaterThan(low);
  });

  it('显式上下限无条件优先', () => {
    expect(chartExtent([1, 2], 0, 10)).toEqual([0, 10]);
    // max < min 是调用方写反了：按上游行为，反转后扩展成非零跨度而不是静默回退
    expect(chartExtent([1, 2], 10, 0)).toEqual([10, 11]);
  });

  it('自动刻度落在易读的步长上', () => {
    const ticks = chartTicks([0, 37]);
    // 步长是 10，所以刻度是 0 / 10 / 20 / 30 / 40
    expect(ticks).toEqual([0, 10, 20, 30, 40]);
  });

  it('显式边界时均匀分成五档', () => {
    expect(chartTicks([], 0, 100)).toEqual([0, 25, 50, 75, 100]);
  });

  it('刻度不带浮点尾差', () => {
    const ticks = chartTicks([0, 0.7]);
    expect(ticks.every((value) => String(value).length <= 4)).toBe(true);
  });
});

describe('chartLegend / hiddenSeriesIndexes', () => {
  it('分类图按系列出图例', () => {
    const options = { series: [{ name: 'A', data: [1] }, { name: 'B', data: [2] }] };
    expect(chartLegend(options, [])).toEqual([
      { key: 'series:0', name: 'A', color: CHART_COLORS[0] },
      { key: 'series:1', name: 'B', color: CHART_COLORS[1] },
    ]);
  });

  it('饼图按数据项出图例', () => {
    const points = normalizeChartData({ type: 'pie', series: series(1, 2) });
    const legend = chartLegend({ type: 'pie', series: series(1, 2) }, points);
    expect(legend.map((entry) => entry.key)).toEqual(['item:0', 'item:1']);
  });

  it('hiddenSeriesIndexes 只认 series 前缀', () => {
    expect([...hiddenSeriesIndexes(['series:0', 'item:2', 'series:3'])]).toEqual([0, 3]);
  });

  it('hiddenIndexes 把 series 与 item 分开', () => {
    const { series, items } = hiddenIndexes(['series:0', 'item:2', 'series:3']);
    expect([...series]).toEqual([0, 3]);
    expect([...items]).toEqual([2]);
  });
});

describe('computeChartLayout — column', () => {
  const layout = computeChartLayout({
    options: { type: 'column', series: series(10, 20, 30) },
    width: 400,
    height: 300,
    format,
  });

  it('绘图区留出刻度与标签的边距', () => {
    expect(layout.plot).toEqual({ left: 62, right: 376, top: 28, bottom: 256, horizontal: false });
  });

  it('每个数据点一个矩形，宽度按分类数均分', () => {
    expect(layout.marks).toHaveLength(3);
    for (const mark of layout.marks) {
      expect(mark.shape.kind).toBe('rect');
    }

    const first = layout.marks[0].shape;
    if (first.kind !== 'rect') throw new Error('unreachable');
    // 单系列时柱宽上限是 42
    expect(first.width).toBeCloseTo(42 * 0.86);
    expect(first.fill).toBe(CHART_COLORS[0]);
  });

  it('数值大的柱子更高，且都从零基线向上', () => {
    const heights = layout.marks.map((mark) => {
      const shape = mark.shape;
      if (shape.kind !== 'rect') throw new Error('unreachable');
      return shape.height;
    });
    expect(heights[0]).toBeLessThan(heights[1]);
    expect(heights[1]).toBeLessThan(heights[2]);
  });

  it('刻度文字与网格线成对出现', () => {
    expect(layout.ticks.length).toBeGreaterThanOrEqual(2);
    for (const tick of layout.ticks) {
      expect(tick.x1).toBe(layout.plot.left);
      expect(tick.x2).toBe(layout.plot.right);
      expect(tick.anchor).toBe('end');
      expect(tick.text.length).toBeGreaterThan(0);
    }
  });

  it('分类标签居中在各自的槽位下', () => {
    expect(layout.categories).toHaveLength(3);
    expect(layout.categories[1].x).toBeCloseTo(
      layout.plot.left + ((1 + 0.5) * (layout.plot.right - layout.plot.left)) / 3,
    );
  });

  it('showAxes=false 时没有刻度与分类标签', () => {
    const bare = computeChartLayout({
      options: { type: 'column', series: series(1), showAxes: false },
      width: 400,
      height: 300,
      format,
    });
    expect(bare.ticks).toHaveLength(0);
    expect(bare.categories).toHaveLength(0);
  });
});

describe('computeChartLayout — bar', () => {
  it('横向布局：左边距更宽，网格线是水平的', () => {
    const layout = computeChartLayout({
      options: { type: 'bar', series: series(5, 9) },
      width: 400,
      height: 300,
      format,
    });

    expect(layout.plot.left).toBe(90);
    expect(layout.plot.horizontal).toBe(true);
    for (const tick of layout.ticks) {
      expect(tick.y1).toBe(layout.plot.top);
      expect(tick.y2).toBe(layout.plot.bottom);
    }
  });

  it('柱子的宽度随数值增长', () => {
    const layout = computeChartLayout({
      options: { type: 'bar', series: series(5, 9) },
      width: 400,
      height: 300,
      format,
    });

    const widths = layout.marks.map((mark) => {
      const shape = mark.shape;
      if (shape.kind !== 'rect') throw new Error('unreachable');
      return shape.width;
    });
    expect(widths[0]).toBeLessThan(widths[1]);
  });
});

describe('computeChartLayout — line / area', () => {
  it('折线按系列连成一条路径，逐点另有圆点', () => {
    const layout = computeChartLayout({
      options: { type: 'line', series: series(1, 2, 3) },
      width: 400,
      height: 300,
      format,
    });

    expect(layout.layers).toHaveLength(1);
    expect(layout.layers[0].shapes).toHaveLength(1);
    const path = layout.layers[0].shapes[0];
    if (path.kind !== 'path') throw new Error('unreachable');
    expect(path.d.startsWith('M')).toBe(true);
    expect(path.fill).toBe('none');
    expect(path.strokeWidth).toBe(3);

    expect(layout.marks).toHaveLength(3);
    expect(layout.marks[0].shape.kind).toBe('circle');
  });

  it('平滑模式用三次曲线', () => {
    const layout = computeChartLayout({
      options: { type: 'line', series: series(1, 2, 3), smooth: true },
      width: 400,
      height: 300,
      format,
    });
    const path = layout.layers[0].shapes[0];
    if (path.kind !== 'path') throw new Error('unreachable');
    expect(path.d).toContain('C');
  });

  it('缺测处断成两段，不跨过去连线', () => {
    const layout = computeChartLayout({
      options: { type: 'line', series: series(1, 2, null, 4, 5) },
      width: 400,
      height: 300,
      format,
    });
    expect(layout.layers[0].shapes).toHaveLength(2);
  });

  it('面积为每段多画一条闭合填充路径', () => {
    const layout = computeChartLayout({
      options: { type: 'area', series: series(1, 2, 3) },
      width: 400,
      height: 300,
      format,
    });
    // 一条面积 + 一条折线
    expect(layout.layers[0].shapes).toHaveLength(2);
    const area = layout.layers[0].shapes[0];
    if (area.kind !== 'path') throw new Error('unreachable');
    expect(area.fillOpacity).toBe(0.18);
    expect(area.d.endsWith('Z')).toBe(true);
  });
});

describe('computeChartLayout — stacked', () => {
  it('堆叠时同一系列的位置上下相接', () => {
    const layout = computeChartLayout({
      options: {
        type: 'column',
        stacked: true,
        series: [
          { name: 'A', data: [10] },
          { name: 'B', data: [10] },
        ],
      },
      width: 400,
      height: 300,
      format,
    });

    const [a, b] = layout.marks;
    const first = a.shape;
    const second = b.shape;
    if (first.kind !== 'rect' || second.kind !== 'rect') throw new Error('unreachable');

    // B 的下边界就是 A 的上边界
    expect(second.y + second.height).toBeCloseTo(first.y);
    // 堆叠时两根柱子同宽同 x
    expect(second.x).toBeCloseTo(first.x);
  });

  it('不堆叠时两个系列左右并排', () => {
    const layout = computeChartLayout({
      options: {
        type: 'column',
        series: [
          { name: 'A', data: [10] },
          { name: 'B', data: [10] },
        ],
      },
      width: 400,
      height: 300,
      format,
    });

    const [a, b] = layout.marks;
    const first = a.shape;
    const second = b.shape;
    if (first.kind !== 'rect' || second.kind !== 'rect') throw new Error('unreachable');
    expect(second.x).toBeGreaterThan(first.x);
    expect(second.y).toBeCloseTo(first.y);
  });
});

describe('computeChartLayout — pie', () => {
  const layout = computeChartLayout({
    options: { type: 'pie', series: [{ name: '占比', data: [1, 1, 2] }] },
    width: 400,
    height: 300,
    format,
  });

  it('每个数据项一个扇区路径', () => {
    expect(layout.marks).toHaveLength(3);
    for (const mark of layout.marks) {
      expect(mark.shape.kind).toBe('path');
    }
  });

  it('占比按值分配角度', () => {
    expect(percentOf(1, 4)).toBe(25);
    expect(percentOf(2, 4)).toBe(50);
    expect(percentOf(1, 0)).toBe(0);
  });

  it('单项占满整圆时用整圆路径而不是退化扇区', () => {
    const full = computeChartLayout({
      options: { type: 'pie', series: [{ name: '全部', data: [5] }] },
      width: 400,
      height: 300,
      format,
    });
    const shape = full.marks[0].shape;
    if (shape.kind !== 'path') throw new Error('unreachable');
    expect(shape.d).toContain('A');
    // 整圆：两条半圆，不连到圆心
    expect(shape.d).not.toContain('L200,150');
  });

  it('全部为零时不产生扇区', () => {
    const empty = computeChartLayout({
      options: { type: 'pie', series: [{ name: '空', data: [0, 0] }] },
      width: 400,
      height: 300,
      format,
    });
    expect(empty.marks).toHaveLength(0);
  });
});

describe('hidden 过滤', () => {
  it('隐藏系列后不再产生该系列的图形', () => {
    const layout = computeChartLayout({
      options: {
        type: 'column',
        series: [
          { name: 'A', data: [1] },
          { name: 'B', data: [2] },
        ],
      },
      width: 400,
      height: 300,
      format,
      hidden: ['series:1'],
    });

    expect(layout.marks).toHaveLength(1);
    expect(layout.marks[0].point.seriesName).toBe('A');
  });
});

describe('hitTestChart', () => {
  const layout = computeChartLayout({
    options: { type: 'column', series: series(10, 20) },
    width: 400,
    height: 300,
    format,
  });

  it('绘图区之外返回 undefined', () => {
    expect(hitTestChart(layout, 0, 0, 'column')).toBeUndefined();
    expect(hitTestChart(layout, 399, 299, 'column')).toBeUndefined();
  });

  it('落在某列范围内命中该列，空隙也算', () => {
    const first = hitTestChart(layout, layout.marks[0].x, layout.plot.bottom - 10, 'column');
    expect(first?.point.dataIndex).toBe(0);
  });

  it('饼图按角度命中', () => {
    const pie = computeChartLayout({
      options: { type: 'pie', series: [{ name: '占比', data: [1, 1] }] },
      width: 400,
      height: 300,
      format,
    });
    const cx = (pie.plot.left + pie.plot.right) / 2;
    const cy = (pie.plot.top + pie.plot.bottom) / 2;
    // 正上方略偏右：第一个扇区（0 → π）
    expect(hitTestChart(pie, cx + 1, cy - 20, 'pie')?.point.dataIndex).toBe(0);
  });

  it('饼图圆环之外返回 undefined', () => {
    const pie = computeChartLayout({
      options: { type: 'pie', series: [{ name: '占比', data: [1, 1] }] },
      width: 400,
      height: 300,
      format,
    });
    expect(hitTestChart(pie, 0, 0, 'pie')).toBeUndefined();
  });
});

describe('relatedMarks', () => {
  it('取同一分类的全部系列', () => {
    const layout = computeChartLayout({
      options: {
        type: 'column',
        series: [
          { name: 'A', data: [1, 2] },
          { name: 'B', data: [3, 4] },
        ],
      },
      width: 400,
      height: 300,
      format,
    });

    const related = relatedMarks(layout.marks, layout.marks[0]);
    expect(related).toHaveLength(2);
    expect(related.map((mark) => mark.point.seriesName).sort()).toEqual(['A', 'B']);
  });

  it('饼图只返回自己', () => {
    const layout = computeChartLayout({
      options: { type: 'pie', series: [{ name: '占比', data: [1, 1] }] },
      width: 400,
      height: 300,
      format,
    });
    expect(relatedMarks(layout.marks, layout.marks[0])).toHaveLength(1);
  });

describe('类型清单', () => {
  it('19 种全部可用，未支持清单为空', () => {
    expect(CHART_ALL_TYPES).toHaveLength(19);
    expect(SUPPORTED_CHART_TYPES).toHaveLength(19);
    // 保留机制但当前没有待办：加新类型时不进 SUPPORTED 就会自动提示
    expect(UNSUPPORTED_CHART_TYPES).toHaveLength(0);
    expect([...SUPPORTED_CHART_TYPES].sort()).toEqual([...CHART_ALL_TYPES].sort());
  });
});

describe('图例在隐藏后仍然完整', () => {
  it('饼图隐藏一项后，图例里那一项还在（否则点不回来）', () => {
    const options = {
      type: 'pie' as const,
      series: [{ name: '占比', data: [{ name: '苹果', value: 1 }, { name: '梨', value: 2 }] }],
    };

    const all = computeChartLayout({ options, width: 400, height: 300, format });
    expect(all.legend.map((entry) => entry.key)).toEqual(['item:0', 'item:1']);

    const hiddenOne = computeChartLayout({
      options,
      width: 400,
      height: 300,
      format,
      hidden: ['item:0'],
    });

    // 图例项数不变，被隐藏的那项仍可点击
    expect(hiddenOne.legend.map((entry) => entry.key)).toEqual(['item:0', 'item:1']);
    // 但图形只剩一个
    expect(hiddenOne.marks).toHaveLength(1);
    expect(hiddenOne.marks[0].point.dataIndex).toBe(1);
  });

  it('饼图隐藏一项后，剩余扇区按新合计铺满整圆', () => {
    const options = {
      type: 'pie' as const,
      series: [{ name: '占比', data: [{ name: 'A', value: 1 }, { name: 'B', value: 3 }] }],
    };

    const hiddenOne = computeChartLayout({
      options,
      width: 400,
      height: 300,
      format,
      hidden: ['item:0'],
    });

    // 只剩 B，它占满整圆
    const shape = hiddenOne.marks[0].shape;
    if (shape.kind !== 'path') throw new Error('unreachable');
    expect(shape.d).not.toContain('L200,150');
  });
});

describe('computeChartLayout — ring / rose', () => {
  const options = (type: 'ring' | 'rose') => ({
    type,
    series: [
      {
        name: '占比',
        data: [
          { name: '苹果', value: 2 },
          { name: '梨', value: 1 },
          { name: '桃', value: 1 },
        ],
      },
    ],
  });

  it('环图挖出内圈，并在中心写合计', () => {
    const layout = computeChartLayout({ options: options('ring'), width: 400, height: 300, format });
    expect(layout.marks).toHaveLength(3);

    // 每个扇区的路径都含内圈反向弧（sweep=0）
    for (const mark of layout.marks) {
      const shape = mark.shape;
      if (shape.kind !== 'path') throw new Error('unreachable');
      expect(shape.d).toContain('0 0 0');
    }

    const texts = layout.background.filter((shape) => shape.kind === 'text');
    expect(texts.map((shape) => (shape.kind === 'text' ? shape.text : ''))).toEqual([
      '4',
      '合计',
    ]);
  });

  it('环图与饼图的角度相同（内圈不影响占比）', () => {
    const pie = computeChartLayout({
      options: { ...options('rose'), type: 'pie' },
      width: 400,
      height: 300,
      format,
    });
    const ring = computeChartLayout({ options: options('ring'), width: 400, height: 300, format });

    // 提示锚点的角度就是扇区中心；两者应当一致
    const angleOf = (x: number, y: number) => Math.atan2(x - 200, 150 - y);
    pie.marks.forEach((mark, index) => {
      expect(angleOf(mark.x, mark.y)).toBeCloseTo(angleOf(ring.marks[index].x, ring.marks[index].y), 3);
    });
  });

  it('玫瑰图等角分区，半径按数值平方根缩放', () => {
    const layout = computeChartLayout({ options: options('rose'), width: 400, height: 300, format });
    expect(layout.marks).toHaveLength(3);

    // 相邻扇区的角度跨度相等。atan2 的值域是 (-π, π]，跨过边界要补一圈。
    const raw = layout.marks.map((mark) => Math.atan2(mark.x - 200, 150 - mark.y));
    const gaps = raw.map((angle, index) =>
      index === 0 ? null : (angle - raw[index - 1] + Math.PI * 2) % (Math.PI * 2),
    );
    expect(gaps[1]).toBeCloseTo(gaps[2] as number, 3);

    // 值大的扇区半径更大：提示锚点离圆心更远
    const radiusOf = (mark: { x: number; y: number }) => Math.hypot(mark.x - 200, mark.y - 150);
    expect(radiusOf(layout.marks[0])).toBeGreaterThan(radiusOf(layout.marks[1]));
  });

  it('零值扇区不生成图形', () => {
    const layout = computeChartLayout({
      options: {
        type: 'ring',
        series: [{ name: '占比', data: [{ name: 'A', value: 0 }, { name: 'B', value: 2 }] }],
      },
      width: 400,
      height: 300,
      format,
    });
    expect(layout.marks).toHaveLength(1);
  });
});

describe('computeChartLayout — radar', () => {
  const options = {
    type: 'radar' as const,
    categories: ['速度', '力量', '耐力', '技巧'],
    series: [
      { name: '甲', data: [8, 6, 4, 7] },
      { name: '乙', data: [5, 9, 7, 3] },
    ],
  };

  it('四层网格 + 四条轴线 + 四个维度名', () => {
    const layout = computeChartLayout({ options, width: 400, height: 320, format });

    const polygons = layout.background.filter((shape) => shape.kind === 'polygon');
    expect(polygons).toHaveLength(4);

    const axisLines = layout.background.filter(
      (shape) => shape.kind === 'path' && shape.d.startsWith('M200,160'),
    );
    expect(axisLines).toHaveLength(4);

    const labels = layout.background.filter((shape) => shape.kind === 'text');
    expect(labels).toHaveLength(4);
  });

  it('每个系列一条闭合多边形 + 四个数据点', () => {
    const layout = computeChartLayout({ options, width: 400, height: 320, format });
    expect(layout.layers).toHaveLength(2);
    expect(layout.marks).toHaveLength(8);

    for (const layer of layout.layers) {
      expect(layer.shapes[0].kind).toBe('polygon');
    }
  });

  it('少于三个维度时退化空布局（线段读不出面积）', () => {
    const layout = computeChartLayout({
      options: { type: 'radar', series: [{ name: 'A', data: [1, 2] }] },
      width: 400,
      height: 300,
      format,
    });
    expect(layout.marks).toHaveLength(0);
    expect(layout.layers).toHaveLength(0);
  });

  it('全系列共用一个值域，不各自归一化', () => {
    const layout = computeChartLayout({ options, width: 400, height: 320, format });
    const [first, second] = layout.layers.map((layer) => layer.shapes[0]);
    // 甲的 8 分必须比乙的 5 分离圆心更远（同一维度的索引 0）
    const radiusOf = (polygon: typeof first, index: number) => {
      if (polygon.kind !== 'polygon') throw new Error('unreachable');
      const [x, y] = polygon.points.split(' ')[index].split(',').map(Number);
      return Math.hypot(x - 200, y - 160);
    };
    expect(radiusOf(first, 0)).toBeGreaterThan(radiusOf(second, 0));
  });
});

describe('computeChartLayout — arcbar / gauge', () => {
  it('arcbar 每个系列第一条弧，读数写在中心', () => {
    const layout = computeChartLayout({
      options: {
        type: 'arcbar',
        min: 0,
        max: 100,
        series: [
          { name: '完成率', data: [75] },
          { name: '准时率', data: [40] },
        ],
      },
      width: 400,
      height: 240,
      format,
    });

    expect(layout.marks).toHaveLength(2);
    // 轨道在背景，读数弧在 mark 的 extra 里
    const tracks = layout.background.filter(
      (shape) => shape.kind === 'path' && shape.role === 'track',
    );
    expect(tracks).toHaveLength(2);

    const readouts = layout.marks.flatMap((mark) =>
      (mark.extra ?? []).filter((shape) => shape.kind === 'text'),
    );
    expect(readouts.map((shape) => (shape.kind === 'text' ? shape.text : ''))).toEqual([
      '75',
      '完成率',
      '40',
      '准时率',
    ]);
  });

  it('gauge 只用第一个系列，并画八段刻度', () => {
    const layout = computeChartLayout({
      options: {
        type: 'gauge',
        min: 0,
        max: 100,
        series: [
          { name: '当前', data: [60] },
          { name: '忽略', data: [90] },
        ],
      },
      width: 400,
      height: 240,
      format,
    });

    expect(layout.marks).toHaveLength(1);
    expect(layout.marks[0].point.seriesName).toBe('当前');

    const ticks = layout.background.filter(
      (shape) => shape.kind === 'path' && shape.role === 'axis',
    );
    expect(ticks).toHaveLength(9);
  });

  it('超出范围的读数被钳制在弧的两端', () => {
    const layout = computeChartLayout({
      options: { type: 'gauge', min: 0, max: 100, series: [{ name: 'A', data: [150] }] },
      width: 400,
      height: 240,
      format,
    });

    const readout = (layout.marks[0].extra ?? []).find(
      (shape) => shape.kind === 'text' && shape.role === 'center-value',
    );
    // 显示原始值，不显示钳制后的值
    expect(readout?.kind === 'text' ? readout.text : '').toBe('150');
  });
});

describe('computeChartLayout — funnel', () => {
  const options = {
    type: 'funnel' as const,
    series: [
      {
        name: '转化',
        data: [
          { name: '曝光', value: 100 },
          { name: '点击', value: 60 },
          { name: '下单', value: 20 },
        ],
      },
    ],
  };

  it('每个阶段一个梯形，阶段名与数值写在中间', () => {
    const layout = computeChartLayout({ options, width: 400, height: 300, format });
    expect(layout.marks).toHaveLength(3);

    for (const mark of layout.marks) {
      expect(mark.shape.kind).toBe('path');
      const text = (mark.extra ?? []).find((shape) => shape.kind === 'text');
      expect(text).toBeDefined();
    }

    const texts = layout.marks.map((mark) => {
      const text = (mark.extra ?? [])[0];
      return text.kind === 'text' ? text.text : '';
    });
    expect(texts).toEqual(['曝光 · 100', '点击 · 60', '下单 · 20']);
  });

  it('保留阶段顺序，宽度随数值收缩', () => {
    const layout = computeChartLayout({ options, width: 400, height: 300, format });

    const upperWidth = (mark: (typeof layout.marks)[number]) => {
      if (mark.shape.kind !== 'path') throw new Error('unreachable');
      const match = /H([\d.]+)/.exec(mark.shape.d);
      return match ? Number(match[1]) : 0;
    };

    expect(upperWidth(layout.marks[0])).toBeGreaterThan(upperWidth(layout.marks[1]));
    expect(upperWidth(layout.marks[1])).toBeGreaterThan(upperWidth(layout.marks[2]));

    // 顺序不重排：第一个阶段的 name 仍是「曝光」
    expect(layout.marks[0].point.name).toBe('曝光');
  });

  it('全部为零时不出图形', () => {
    const layout = computeChartLayout({
      options: { type: 'funnel', series: [{ name: 'A', data: [0, 0] }] },
      width: 400,
      height: 300,
      format,
    });
    expect(layout.marks).toHaveLength(0);
  });
});

describe('computeChartLayout — word', () => {
  const options = {
    type: 'word' as const,
    series: [
      {
        name: '词频',
        data: [
          { name: '岛屿', value: 100 },
          { name: '动物', value: 60 },
          { name: '森林', value: 30 },
          { name: '海风', value: 10 },
        ],
      },
    ],
  };

  it('每个词一个 text 形状，字号随数值递减', () => {
    const layout = computeChartLayout({ options, width: 400, height: 300, format });
    expect(layout.marks).toHaveLength(4);

    const sizes = layout.marks.map((mark) => {
      const shape = mark.shape;
      return shape.kind === 'text' ? (shape.fontSize ?? 0) : 0;
    });
    expect(sizes[0]).toBeGreaterThan(sizes[1]);
    expect(sizes[1]).toBeGreaterThan(sizes[2]);
  });

  it('排版是确定性的：同样输入两次得到同一结果', () => {
    const first = computeChartLayout({ options, width: 400, height: 300, format });
    const second = computeChartLayout({ options, width: 400, height: 300, format });

    expect(first.marks.map((mark) => [mark.x, mark.y])).toEqual(
      second.marks.map((mark) => [mark.x, mark.y]),
    );
  });

  it('词与词的外框不重叠', () => {
    const layout = computeChartLayout({ options, width: 400, height: 300, format });

    const boxes = layout.marks.map((mark) => {
      const shape = mark.shape;
      const fontSize = shape.kind === 'text' ? (shape.fontSize ?? 0) : 0;
      const units = Array.from(mark.point.name).reduce(
        (sum, char) => sum + ((char.codePointAt(0) ?? 0) > 127 ? 1 : 0.7),
        0,
      );
      return { x: mark.x, w: units * fontSize, y: mark.y, h: fontSize * 1.5 };
    });

    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const a = boxes[i];
        const b = boxes[j];
        const overlap =
          Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
        expect(overlap).toBe(false);
      }
    }
  });
});

describe('computeChartLayout — map', () => {
  const regions = [
    {
      name: '北岛',
      polygons: [
        [
          [0, 0],
          [2, 0],
          [2, 2],
          [0, 2],
        ] as [number, number][],
      ],
    },
    {
      name: '南岛',
      polygons: [
        [
          [3, 0],
          [5, 0],
          [5, 2],
          [3, 2],
        ] as [number, number][],
      ],
    },
  ];

  it('有数据的区域成为 mark，没数据的区域进背景', () => {
    const layout = computeChartLayout({
      options: {
        type: 'map',
        regions,
        series: [{ name: '人口', data: [{ name: '北岛', value: 10 }] }],
      },
      width: 400,
      height: 300,
      format,
    });

    expect(layout.marks).toHaveLength(1);
    expect(layout.marks[0].point.name).toBe('北岛');
    // 南岛没有数据，仍然画出来（否则地图缺一块）
    expect(layout.background).toHaveLength(1);
    expect(layout.background[0].kind).toBe('path');
  });

  it('没有轮廓时不画任何图形', () => {
    const layout = computeChartLayout({
      options: { type: 'map', series: [{ name: '人口', data: [1] }] },
      width: 400,
      height: 300,
      format,
    });
    expect(layout.marks).toHaveLength(0);
    expect(layout.background).toHaveLength(0);
  });

  it('少于三个点的轮廓被丢弃', () => {
    const layout = computeChartLayout({
      options: {
        type: 'map',
        regions: [{ name: '退化', polygons: [[[0, 0], [1, 1]] as [number, number][]] }],
        series: [{ name: '人口', data: [{ name: '退化', value: 1 }] }],
      },
      width: 400,
      height: 300,
      format,
    });
    expect(layout.marks).toHaveLength(0);
  });

  it('数值越高填充越不透明', () => {
    const layout = computeChartLayout({
      options: {
        type: 'map',
        regions,
        series: [
          {
            name: '人口',
            data: [
              { name: '北岛', value: 1 },
              { name: '南岛', value: 100 },
            ],
          },
        ],
      },
      width: 400,
      height: 300,
      format,
    });

    const opacityOf = (mark: (typeof layout.marks)[number]) =>
      mark.shape.kind === 'path' ? (mark.shape.fillOpacity ?? 0) : 0;
    expect(opacityOf(layout.marks[1])).toBeGreaterThan(opacityOf(layout.marks[0]));
  });
});

describe('computeChartLayout — candle', () => {
  const candles = [
    { name: '周一', open: 10, close: 14, low: 8, high: 16 },
    { name: '周二', open: 14, close: 11, low: 9, high: 15 },
  ];

  it('影线是 path，实体是 rect', () => {
    const layout = computeChartLayout({
      options: { type: 'candle', series: [{ name: '股价', data: candles }] },
      width: 400,
      height: 300,
      format,
    });

    expect(layout.marks).toHaveLength(2);
    for (const mark of layout.marks) {
      expect(mark.shape.kind).toBe('path');
      expect(mark.extra?.[0].kind).toBe('rect');
    }
  });

  it('收盘高于开盘用上涨色，反之下跌色', () => {
    const layout = computeChartLayout({
      options: { type: 'candle', series: [{ name: '股价', data: candles }] },
      width: 400,
      height: 300,
      format,
    });

    const colorOf = (mark: (typeof layout.marks)[number]) =>
      mark.shape.kind === 'path' ? mark.shape.stroke : '';
    expect(colorOf(layout.marks[0])).toBe('#dc7367');
    expect(colorOf(layout.marks[1])).toBe('#3b9d85');
  });

  it('不自洽的 OHLC 整根丢弃', () => {
    const layout = computeChartLayout({
      options: {
        type: 'candle',
        series: [
          {
            name: '股价',
            data: [
              { open: 10, close: 12, low: 11, high: 16 },
              { open: 10, close: 12, low: 8, high: 11 },
              candles[0],
            ],
          },
        ],
      },
      width: 400,
      height: 300,
      format,
    });

    // 前两根不自洽（low 高于 min(open, close) 或 high 低于 max），只剩第三根
    expect(layout.marks).toHaveLength(1);
  });

  it('数值轴范围覆盖整根影线，不只是收盘价', () => {
    const layout = computeChartLayout({
      options: { type: 'candle', series: [{ name: '股价', data: [candles[0]] }] },
      width: 400,
      height: 300,
      format,
    });

    const maxTick = layout.ticks[layout.ticks.length - 1].value;
    expect(maxTick).toBeGreaterThanOrEqual(16);
  });
});

describe('computeChartLayout — scatter / bubble / time', () => {
  it('散点用数值横轴，x 的真实间距体现在位置差上', () => {
    const layout = computeChartLayout({
      options: {
        type: 'scatter',
        series: [
          {
            name: '样本',
            data: [
              { x: 0, y: 1, name: 'a' },
              { x: 1, y: 2, name: 'b' },
              { x: 9, y: 3, name: 'c' },
            ],
          },
        ],
      },
      width: 400,
      height: 300,
      format,
    });

    expect(layout.marks).toHaveLength(3);
    const gap1 = layout.marks[1].x - layout.marks[0].x;
    const gap2 = layout.marks[2].x - layout.marks[1].x;
    // x 从 1 到 9 的距离远大于 0 到 1
    expect(gap2).toBeGreaterThan(gap1 * 5);
  });

  it('散点必须有 x 与 y，缺失点被丢弃', () => {
    const layout = computeChartLayout({
      options: {
        type: 'scatter',
        series: [{ name: '样本', data: [{ x: 1, y: 2 }, { value: 5 }, { x: 2 }] }],
      },
      width: 400,
      height: 300,
      format,
    });
    expect(layout.marks).toHaveLength(1);
  });

  it('气泡半径按权重平方根缩放', () => {
    const layout = computeChartLayout({
      options: {
        type: 'bubble',
        series: [
          {
            name: '样本',
            data: [
              { x: 1, y: 1, size: 1 },
              { x: 2, y: 2, size: 4 },
            ],
          },
        ],
      },
      width: 400,
      height: 300,
      format,
    });

    const radiusOf = (mark: (typeof layout.marks)[number]) =>
      mark.shape.kind === 'circle' ? mark.shape.r : 0;
    // 权重 4 倍 → 半径 2 倍
    expect(radiusOf(layout.marks[1]) / radiusOf(layout.marks[0])).toBeCloseTo(2, 5);
  });

  it('气泡权重非正时丢弃', () => {
    const layout = computeChartLayout({
      options: {
        type: 'bubble',
        series: [
          {
            name: '样本',
            data: [
              { x: 1, y: 1, size: 1 },
              { x: 2, y: 2, size: 0 },
              { x: 3, y: 3, size: -1 },
            ],
          },
        ],
      },
      width: 400,
      height: 300,
      format,
    });
    expect(layout.marks).toHaveLength(1);
  });

  it('时序图连成路径，并按数值横轴排布', () => {
    const layout = computeChartLayout({
      options: {
        type: 'time',
        series: [
          {
            name: '负载',
            data: [
              { x: 0, y: 10 },
              { x: 60_000, y: 30 },
              { x: 180_000, y: 20 },
            ],
          },
        ],
      },
      width: 400,
      height: 300,
      format,
    });

    expect(layout.layers).toHaveLength(1);
    expect(layout.marks).toHaveLength(3);
  });
});

describe('computeChartLayout — mix / mount', () => {
  it('mix：柱系列与线系列同时存在', () => {
    const layout = computeChartLayout({
      options: {
        type: 'mix',
        series: [
          { name: '销量', type: 'column', data: [10, 20, 30] },
          { name: '趋势', type: 'line', data: [12, 18, 28] },
        ],
      },
      width: 400,
      height: 300,
      format,
    });

    const kinds = layout.marks.map((mark) => mark.point.seriesName);
    const rects = layout.marks.filter((mark) => mark.shape.kind === 'rect');
    const circles = layout.marks.filter((mark) => mark.shape.kind === 'circle');

    expect(kinds.filter((name) => name === '销量')).toHaveLength(3);
    expect(rects).toHaveLength(3);
    expect(circles).toHaveLength(3);
    // 线系列另有一条整段路径
    expect(layout.layers).toHaveLength(1);
  });

  it('mount：每个点是钟形路径，峰顶落在数值高度', () => {
    const layout = computeChartLayout({
      options: { type: 'mount', series: [{ name: '峰', data: [10, 20] }] },
      width: 400,
      height: 300,
      format,
    });

    expect(layout.marks).toHaveLength(2);
    for (const mark of layout.marks) {
      const shape = mark.shape;
      if (shape.kind !== 'path') throw new Error('unreachable');
      expect(shape.d.endsWith('Z')).toBe(true);
    }

    // 值大的峰更高（y 更小）
    expect(layout.marks[1].y).toBeLessThan(layout.marks[0].y);
  });

  it('mount 平滑模式用三次曲线', () => {
    const layout = computeChartLayout({
      options: { type: 'mount', smooth: true, series: [{ name: '峰', data: [10] }] },
      width: 400,
      height: 300,
      format,
    });
    const shape = layout.marks[0].shape;
    expect(shape.kind === 'path' ? shape.d : '').toContain('C');
  });
});

describe('装饰层', () => {
  it('笛卡尔族把网格线放到 background，ticks 只留文字信息', () => {
    const layout = computeChartLayout({
      options: { type: 'column', series: [{ name: 'A', data: [1, 2] }] },
      width: 400,
      height: 300,
      format,
    });

    expect(layout.background.length).toBe(layout.ticks.length);
    for (const shape of layout.background) {
      expect(shape.kind).toBe('path');
    }
  });

  it('showAxes=false 时 background 为空', () => {
    const layout = computeChartLayout({
      options: { type: 'column', showAxes: false, series: [{ name: 'A', data: [1] }] },
      width: 400,
      height: 300,
      format,
    });
    expect(layout.background).toHaveLength(0);
  });
});
});

describe('进场动画', () => {
  const base = {
    width: 480,
    height: 300,
    format: (value: number) => String(value),
  };

  const layoutOf = (options: Record<string, unknown>) =>
    computeChartLayout({ ...base, options } as never);

  it('柱状图的标记从底部生长，且同时入场（参考站无逐项延迟）', () => {
    const layout = layoutOf({
      type: 'column',
      categories: ['一', '二', '三'],
      series: [{ name: '访问', data: [10, 20, 30] }],
    });

    expect(layout.marks.map((mark) => mark.entry?.kind)).toEqual(['grow-y', 'grow-y', 'grow-y']);
    // reference 站的 cartesian-entry 没有 `transition-delay`：所有柱一起长高。
    for (const mark of layout.marks) expect(mark.entry!.delayRatio).toBe(0);
  });

  it('只有漏斗 / 词云 / 地图逐项错开，跨度是入场时长的 0.3 倍', () => {
    const funnel = layoutOf({
      type: 'funnel',
      series: [{ name: 's', data: [{ name: 'a', value: 3 }, { name: 'b', value: 2 }, { name: 'c', value: 1 }] }],
    });
    expect(funnel.marks.map((mark) => mark.entry!.delayRatio)).toEqual([0, 0.15, 0.3]);

    // 其余族一律 0，哪怕项数很多。
    const scatter = layoutOf({
      type: 'scatter',
      series: [{ name: 's', data: Array.from({ length: 8 }, (_, i) => ({ name: `p${i}`, value: i, x: i, y: i })) }],
    });
    for (const mark of scatter.marks) expect(mark.entry!.delayRatio).toBe(0);
  });

  it('柱 / 山峰从基线缩放，条从零刻度线缩放（不是画布中心）', () => {
    // 480×300、默认量程：left=62，plot 宽度 = 480-62-8 → 这里只断言「原点在
    // 左边 + 纵轴基线上」，也就是 x=0、y=底部刻度对应的 y。
    const column = layoutOf({
      type: 'column',
      categories: ['一', '二'],
      series: [{ name: 's', data: [10, 20] }],
    });
    for (const mark of column.marks) {
      expect(mark.entryHint?.originX).toBe(0);
      // 基线是 0 刻度的 y（height=300 时画到 256）。
      expect(mark.entryHint?.originY).toBeCloseTo(256, 0);
    }

    const bar = layoutOf({
      type: 'bar',
      categories: ['甲', '乙'],
      series: [{ name: 's', data: [1, 2] }],
    });
    for (const mark of bar.marks) {
      // 零点在数值轴 0 刻度（横条图左侧留了刻度文字的位置，left=90）。
      expect(mark.entryHint?.originX).toBeCloseTo(90, 0);
      expect(mark.entryHint?.originY).toBe(0);
    }

    const mount = layoutOf({
      type: 'mount',
      categories: ['甲', '乙'],
      series: [{ name: 's', data: [1, 2] }],
    });
    expect(mount.marks[0]!.entryHint?.originY).toBeCloseTo(256, 0);
  });

  it('mix 的柱子随整组擦出，本身不缩放', () => {
    const layout = layoutOf({
      type: 'mix',
      categories: ['一', '二'],
      series: [
        { name: '柱', type: 'column', data: [1, 2] },
        { name: '线', type: 'line', data: [2, 1] },
      ],
    });
    expect(layout.entry?.wipe).toBe(true);
    for (const mark of layout.marks) expect(mark.entry!.kind).toBe('none');
  });

  it('条状图横向生长；折线与面积的路径层是描出来', () => {
    const bar = layoutOf({ type: 'bar', categories: ['甲', '乙'], series: [{ name: 's', data: [1, 2] }] });
    expect(bar.marks[0]!.entry!.kind).toBe('grow-x');

    const line = layoutOf({ type: 'line', categories: ['甲', '乙'], series: [{ name: 's', data: [1, 2] }] });
    // 折线族是整组擦出，不是描线：图形本身淡入，缩到 0 会与擦出的线脱节。
    expect(line.entry?.wipe).toBe(true);
    // 图形本身不动：参考站的折线只有 `.label` 淡入，图形由整组擦出显现。
    expect(line.marks[0]!.entry!.kind).toBe('none');
  });

  it('扇区族整组扫过，图形本身只淡入', () => {
    const layout = layoutOf({ type: 'pie', series: [{ name: 's', data: [{ name: 'a', value: 1 }, { name: 'b', value: 2 }] }] });
    expect(layout.entry?.sweep).toBe(true);
    // 两级动画会打架：sweep 已经在「显现」了，图形再缩放就是双重效果。
    for (const mark of layout.marks) expect(mark.entry!.kind).toBe('none');
    // 遮罩圆要罩满整张画布：半径是「中心到角落」的一半，不是数据半径。
    const center = layout.entry!.sweepCenter!;
    expect(center.radius).toBeCloseTo(Math.hypot(center.cx, center.cy) / 2, 6);
  });

  it('雷达的面积轮廓与数据点一起入场（参考站同一个 .radar 类）', () => {
    const layout = layoutOf({
      type: 'radar',
      categories: ['a', 'b', 'c'],
      series: [{ name: 's', data: [1, 2, 3] }],
    });
    // 数据点：从画布中心放大
    expect(layout.marks[0]!.entry!.kind).toBe('scale');
    expect(layout.marks[0]!.entry!.box).toBe('view');
    // 面积轮廓：同一个入场，绕画布中心 —— 少了它，入场时轮廓会「一开场就完整」
    expect(layout.layers).toHaveLength(1);
    expect(layout.layers[0]!.entry?.kind).toBe('scale');
    expect(layout.layers[0]!.entry?.box).toBe('view');
  });

  it('折线 / 面积的路径图层不参与缩放（只靠整组擦出）', () => {
    const line = layoutOf({
      type: 'line',
      categories: ['a', 'b'],
      series: [{ name: 's', data: [1, 2] }],
    });
    expect(line.entry?.wipe).toBe(true);
    for (const layer of line.layers) expect(layer.entry).toBeUndefined();
  });

  it('雷达从中心放大；漏斗从顶边；词云不全隐藏；地图填充渐变', () => {
    expect(layoutOf({ type: 'radar', categories: ['a', 'b', 'c'], series: [{ name: 's', data: [1, 2, 3] }] }).marks[0]!.entry!.kind).toBe('scale');
    expect(layoutOf({ type: 'funnel', series: [{ name: 's', data: [{ name: 'a', value: 3 }, { name: 'b', value: 1 }] }] }).marks[0]!.entry!.kind).toBe('grow-top');
    expect(layoutOf({ type: 'word', series: [{ name: 's', data: [{ name: 'a', value: 3 }] }] }).marks[0]!.entry!.kind).toBe('shrink');
  });

  it('进度弧画整条轨道，比例走 stroke-dashoffset（d 属性无法过渡）', () => {
    const arc = layoutOf({ type: 'arcbar', series: [{ name: 's', data: [25] }], min: 0, max: 100 });
    const progress = arc.marks[0]!.extra!.find((shape) => shape.role === 'progress')!;
    if (progress.kind !== 'path') throw new Error('进度弧应是 path');

    // 几何必须是整条轨道：两端角度与量程起止一致。
    const track = arc.background.find((shape) => shape.role === 'track');
    if (track?.kind !== 'path') throw new Error('轨道应是 path');
    expect(progress.d).toBe(track.d);

    expect(progress.dash).toBe('1 2');
    // 读 25% → 显示 25% → dashoffset 0.75
    expect(progress.dashOffset).toBeCloseTo(0.75, 6);
    expect(progress.hidden).toBe(false);

    // 读数为 0 时不删元素（删了就没有过渡），而是 dashoffset=1 + hidden。
    const zero = layoutOf({ type: 'arcbar', series: [{ name: 's', data: [0] }], min: 0, max: 100 });
    const zeroProgress = zero.marks[0]!.extra!.find((shape) => shape.role === 'progress')!;
    if (zeroProgress.kind !== 'path') throw new Error('进度弧应是 path');
    expect(zeroProgress.dashOffset).toBe(1);
    expect(zeroProgress.hidden).toBe(true);
  });

  it('仪表盘指针固定几何 + rotate（角度画进 d 就无法过渡）', () => {
    const gauge = layoutOf({ type: 'gauge', series: [{ name: 's', data: [40] }], min: 0, max: 100 });
    const needle = gauge.marks[0]!.extra!.find((shape) => shape.role === 'needle')!;
    if (needle.kind !== 'path') throw new Error('指针应是 path');

    // 几何必须是「从中心竖直向上」，与参考站的 <line> 同构。
    const cx = gauge.marks[0]!.x;
    const cy = gauge.marks[0]!.y;
    expect(needle.d.startsWith(`M${cx},${cy} L${cx},`)).toBe(true);

    // 角度在 rotate 上：40% → -135 + 0.4 * 270 = -27deg。
    expect(needle.rotate).toBeCloseTo(-27, 4);
    expect(needle.originX).toBe(cx);
    expect(needle.originY).toBe(cy);
  });

  it('指示器族标出 arc / needle；指针绕真实轴心且从零刻度出发', () => {
    const arc = layoutOf({ type: 'arcbar', series: [{ name: 's', data: [40] }], min: 0, max: 100 });
    expect(arc.entry?.indicator).toBe('arc');
    const gauge = layoutOf({ type: 'gauge', series: [{ name: 's', data: [40] }], min: 0, max: 100 });
    expect(gauge.entry?.indicator).toBe('needle');
    // 指针几何固定在竖直向上，入场起始角是绝对视觉角：零刻度在量程的 0% 处。
    expect(gauge.marks[0]!.entry!.startAngle).toBeCloseTo(-135, 4);
    // 轴心是 (width/2, height/2 + 20)，不是画布中心。
    expect(gauge.marks[0]!.entry!.originX).toBe(240);
    expect(gauge.marks[0]!.entry!.originY).toBe(170);
  });

  it('扇区外标签显示名称并按左右分侧，不是数值', () => {
    const layout = layoutOf({
      type: 'pie',
      showLabels: true,
      series: [
        {
          name: '面积',
          data: [
            { name: '果园', value: 38 },
            { name: '海岸', value: 27 },
            { name: '营地', value: 21 },
            { name: '花田', value: 14 },
          ],
        },
      ],
    });

    // 参考站的扇区标签是名称，不是「数值 · 百分比」
    expect(layout.marks.map((mark) => mark.label?.text)).toEqual(['果园', '海岸', '营地', '花田']);

    const cx = layout.polarPlot!.cx;
    for (const mark of layout.marks) {
      const label = mark.label!;
      // 左侧贴 end、右侧贴 start：文字朝外延伸，不压回扇区
      expect(label.anchor).toBe(label.x < cx ? 'end' : 'start');
      // y 用极坐标原值，不做 +4 基线补偿（那是图内居中标签用的）
      expect(Number.isFinite(label.y)).toBe(true);
    }
  });

  it('玫瑰图同样显示名称；关闭 showLabels 时没有外圈标签', () => {
    const rose = layoutOf({
      type: 'rose',
      showLabels: true,
      series: [
        { name: 's', data: [{ name: '春', value: 4 }, { name: '夏', value: 3 }, { name: '秋', value: 2 }] },
      ],
    });
    expect(rose.marks.map((mark) => mark.label?.text)).toEqual(['春', '夏', '秋']);

    const off = layoutOf({
      type: 'pie',
      series: [{ name: 's', data: [{ name: 'a', value: 1 }, { name: 'b', value: 2 }] }],
    });
    for (const mark of off.marks) expect(mark.label).toBeUndefined();
  });

  it('仪表盘只抬高顶部刻度，0% / 100% 保持原位', () => {
    const layout = layoutOf({ type: 'gauge', series: [{ name: 's', data: [40] }], min: 0, max: 100 });
    const ticks = layout.background.filter(
      (shape) => shape.kind === 'text' && shape.role === 'axis-label',
    ) as Extract<ChartShape, { kind: 'text' }>[];

    const labels = ticks.map((shape) => shape.text);
    // 测试里的 format 是 String(value)
    expect(labels).toEqual(['0', '50', '100']);

    // 三个刻度在同一个半径上，y 差异只来自角度与顶部那 3px 抬升。
    const [low, mid, high] = ticks;

    // 0% 与 100% 关于竖直轴对称：y 相同，且都不抬升。
    expect(low!.y).toBeCloseTo(high!.y, 6);
    expect(low!.x).toBeLessThan(mid!.x);
    expect(high!.x).toBeGreaterThan(mid!.x);

    // 从 0% 刻度反推圆心与标签半径（polar 用 y 向上的数学坐标）：
    //   0% 在 -135°，故 cx - low.x = R·cos45°，low.y = cy + R·sin45° + 4
    const cx = mid!.x;
    const R = (cx - low!.x) / Math.SQRT1_2;
    const cy = low!.y - 4 - R * Math.SQRT1_2;

    // 顶部刻度在 0°：未抬升应是 cy - R + 4，实际再高 3px。
    expect(mid!.y).toBeCloseTo(cy - R + 4 - 3, 6);
    // 0% / 100% 未抬升
    expect(low!.y).toBeCloseTo(cy + R * Math.SQRT1_2 + 4, 6);
  });

  it('仪表盘 min < 0 时从零刻度入场，而不是量程起点', () => {
    // min=-100, max=100：零刻度在半圆正中，视觉角 0deg。
    const gauge = layoutOf({ type: 'gauge', series: [{ name: 's', data: [50] }], min: -100, max: 100 });
    expect(gauge.marks[0]!.entry!.startAngle).toBeCloseTo(0, 4);
    // 进度弧画整条轨道，起始比例就是零刻度在量程里的位置：50%。
    expect(gauge.marks[0]!.entry!.arcStart).toBeCloseTo(0.5, 6);
  });

  it('延迟比例为 0 或只有一项时不错开', () => {
    expect(staggerRatio(0, 1, 0.3)).toBe(0);
    expect(staggerRatio(3, 8, 0)).toBe(0);
    expect(staggerRatio(7, 8, 0.3)).toBe(0.3);
    expect(staggerRatio(1, 8, 0.3)).toBeCloseTo(0.0429, 4);
  });

  it('duration <= 0 直接结束，不进入待播态', () => {
    const phases: string[] = [];
    const controller = createChartEntry({ duration: 0, onChange: (phase) => phases.push(phase) });
    // 必须给一个真实元素：没有元素时是「还没挂载」，不该开始播。
    controller.observe(document.createElement('div'));
    expect(phases.at(-1)).toBe('done');
    controller.finish();
    expect(phases.at(-1)).toBe('done');
    controller.dispose();
  });

  it('finish 把待播态推到完成，dispose 后不再回调', () => {
    const phases: string[] = [];
    const controller = createChartEntry({ duration: 5000, onChange: (phase) => phases.push(phase) });
    controller.observe(document.createElement('div'));
    // 无论 IO 是否存在，finish 都要能把「待播 / 播放中」收口到完成。
    controller.finish();
    expect(phases.at(-1)).toBe('done');
    controller.dispose();
    const before = phases.length;
    controller.finish();
    expect(phases.length).toBe(before);
  });
});

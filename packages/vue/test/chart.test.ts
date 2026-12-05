import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import { nextTick } from 'vue';

import { Chart } from '../src/chart/index.js';

enableAutoUnmount(afterEach);

const marks = () => Array.from(document.querySelectorAll<SVGElement>('[data-mark]'));
const part = (name: string) => document.querySelector<Element>(`[data-part="${name}"]`);
const legendButtons = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-part="legend-item"]'));

/**
 * jsdom 没有在 SVGElement 上实现 focus（只有 HTMLElement 有）。
 * 补一个只记录 activeElement 的实现，让键盘导航可以被断言。
 */
beforeAll(() => {
  (SVGElement.prototype as unknown as { focus: () => void }).focus = function focus(
    this: SVGElement,
  ) {
    Object.defineProperty(document, 'activeElement', { value: this, configurable: true });
  };
});

const series = [{ name: '访问量', data: [10, 20, 30] }];

const mountChart = (props: Record<string, unknown> = {}) =>
  mount(Chart, { attachTo: document.body, props: { width: 400, ...props } });

async function fire(target: Element, type: string) {
  target.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
  await nextTick();
}

async function press(key: string) {
  part('svg')!.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
  );
  await nextTick();
}

describe('Chart', () => {
  it('渲染 root 的 type 修饰符与标题', () => {
    mountChart({ type: 'column', series, title: '月度访问' });

    const root = document.querySelector('.animal-chart')!;
    expect(root.className).toBe('animal-chart animal-chart--column');
    expect(root.getAttribute('role')).toBe('figure');
    expect(root.hasAttribute('data-empty')).toBe(false);
    expect(root.hasAttribute('data-loading')).toBe(false);
    expect(part('title')!.textContent).toBe('月度访问');
    expect(part('svg')!.getAttribute('width')).toBe('400');
  });

  it('description 渲染在标题下方', () => {
    mountChart({ series, title: '标题', description: '说明' });
    expect(part('description')!.textContent).toBe('说明');
  });

  it('column：每个数据点一个矩形，数值大的更高', () => {
    mountChart({ series });

    expect(marks()).toHaveLength(3);
    for (const mark of marks()) {
      expect(mark.querySelector('rect')).not.toBeNull();
    }
    const heights = marks().map((mark) =>
      Number(mark.querySelector('rect')!.getAttribute('height')),
    );
    expect(heights[0]).toBeLessThan(heights[1]);
    expect(heights[1]).toBeLessThan(heights[2]);
  });

  it('bar：plot 带 data-horizontal，图形仍是矩形', () => {
    mountChart({ type: 'bar', series });
    expect(part('plot')!.hasAttribute('data-horizontal')).toBe(true);
    expect(marks()).toHaveLength(3);
    for (const mark of marks()) {
      expect(mark.querySelector('rect')).not.toBeNull();
    }
  });

  it('line：整条路径 + 逐点圆点', () => {
    mountChart({ type: 'line', series });
    expect(document.querySelectorAll('svg path').length).toBeGreaterThan(0);
    for (const mark of marks()) {
      expect(mark.querySelector('circle')).not.toBeNull();
    }
  });

  it('area：多一条带透明度的闭合路径', () => {
    mountChart({ type: 'area', series });
    const paths = Array.from(document.querySelectorAll('svg path'));
    expect(paths.some((path) => path.getAttribute('fill-opacity') === '0.18')).toBe(true);
  });

  it('pie：扇区 + 按数据项出图例', () => {
    mountChart({
      type: 'pie',
      series: [
        {
          name: '占比',
          data: [
            { name: '苹果', value: 1 },
            { name: '梨', value: 3 },
          ],
        },
      ],
    });

    expect(marks()).toHaveLength(2);
    for (const mark of marks()) {
      expect(mark.querySelector('path')).not.toBeNull();
    }
    expect(legendButtons().map((button) => button.textContent)).toEqual(['苹果', '梨']);
  });

  it('pie：提示只列当前扇区并附占比', async () => {
    mountChart({
      type: 'pie',
      series: [
        {
          name: '占比',
          data: [
            { name: '苹果', value: 1 },
            { name: '梨', value: 3 },
          ],
        },
      ],
    });

    await fire(marks()[0], 'pointerenter');
    expect(part('tooltip-title')!.textContent).toBe('苹果');
    expect(document.querySelectorAll('[data-part="tooltip-item"]')).toHaveLength(1);
    expect(part('tooltip-value')!.textContent).toBe('1 · 25%');
    expect(part('crosshair')).toBeNull();
  });

  it('刻度与分类标签成对出现，showAxes=false 时都没有', () => {
    const first = mountChart({ series, categories: ['一月', '二月', '三月'] });
    expect(part('axis-label')!.querySelectorAll('text').length).toBeGreaterThan(3);
    first.unmount();

    mountChart({ series, showAxes: false });
    expect(part('background')).toBeNull();
    expect(part('axis-label')).toBeNull();
  });

  it('showLabels 在图形上标数值', () => {
    mountChart({ series, showLabels: true });
    const labels = Array.from(document.querySelectorAll('[data-part="value-label"]'));
    expect(labels).toHaveLength(3);
    expect(labels[0].textContent).toBe('10');
  });

  it('aria-label 给出系列名、分类名与数值', () => {
    mountChart({ series, categories: ['一月', '二月', '三月'] });
    expect(marks()[0].getAttribute('aria-label')).toBe('访问量 一月 10');
    expect(marks()[0].getAttribute('role')).toBe('img');
    expect(marks()[0].getAttribute('tabindex')).toBe('0');
  });

  it('悬停显示提示，同分类聚合全部系列', async () => {
    mountChart({
      series: [
        { name: 'A', data: [10, 20] },
        { name: 'B', data: [5, 15] },
      ],
      categories: ['一月', '二月'],
    });

    await fire(marks()[0], 'pointerenter');
    expect(part('tooltip')).not.toBeNull();
    expect(part('tooltip-title')!.textContent).toBe('一月');
    expect(document.querySelectorAll('[data-part="tooltip-item"]')).toHaveLength(2);

    await fire(marks()[0], 'pointerleave');
    expect(part('tooltip')).toBeNull();
  });

  it('tooltip=false 时不显示提示', async () => {
    mountChart({ series, tooltip: false });
    await fire(marks()[0], 'pointerenter');
    expect(part('tooltip')).toBeNull();
  });

  it('十字准线跟随活动图形，tooltip.crosshair=false 时不画', async () => {
    const first = mountChart({ series });
    await fire(marks()[1], 'pointerenter');
    expect(part('crosshair')).not.toBeNull();
    // 线画在活动列上
    expect(Number(part('crosshair')!.getAttribute('x1'))).toBeCloseTo(
      Number(marks()[1].querySelector('rect')!.getAttribute('x')) +
        Number(marks()[1].querySelector('rect')!.getAttribute('width')) / 2,
    );
    first.unmount();

    mountChart({ series, tooltip: { crosshair: false } });
    await fire(marks()[0], 'pointerenter');
    expect(part('crosshair')).toBeNull();
  });

  it('点击图形锁定读数，再次点击解除', async () => {
    const onDatumClick = vi.fn();
    mountChart({ series, categories: ['一月', '二月', '三月'], onDatumClick });

    await fire(marks()[1], 'click');
    expect(marks()[1].hasAttribute('data-selected')).toBe(true);
    expect(onDatumClick).toHaveBeenCalledWith(
      expect.objectContaining({ name: '二月', value: 20, seriesName: '访问量' }),
    );

    // 锁定后移开指针，提示仍在
    await fire(marks()[1], 'pointerleave');
    expect(part('tooltip')!.textContent).toContain('二月');

    await fire(marks()[1], 'click');
    expect(marks()[1].hasAttribute('data-selected')).toBe(false);
  });

  it('selectable=false 时点击不锁定', async () => {
    mountChart({ series, selectable: false });
    await fire(marks()[0], 'click');
    expect(marks()[0].hasAttribute('data-selected')).toBe(false);
  });

  it('图例点击隐藏该系列，图形随之消失；再点恢复', async () => {
    mountChart({
      series: [
        { name: 'A', data: [10] },
        { name: 'B', data: [20] },
      ],
    });

    expect(marks()).toHaveLength(2);
    await fire(legendButtons()[1], 'click');

    expect(legendButtons()[1].hasAttribute('data-hidden')).toBe(true);
    expect(legendButtons()[1].getAttribute('aria-pressed')).toBe('false');
    // 隐藏后只剩一个系列
    expect(marks()).toHaveLength(1);

    await fire(legendButtons()[1], 'click');
    expect(marks()).toHaveLength(2);
  });

  it('全部隐藏时显示空态', async () => {
    mountChart({ series });
    await fire(legendButtons()[0], 'click');
    expect(part('empty')).not.toBeNull();
    expect(part('empty')!.textContent).toBe('暂无数据');
  });

  it('pie：按项图例隐藏后扇区消失，图例项仍在（否则点不回来）', async () => {
    mountChart({
      type: 'pie',
      series: [
        {
          name: '占比',
          data: [
            { name: '苹果', value: 1 },
            { name: '梨', value: 3 },
            { name: '桃', value: 2 },
          ],
        },
      ],
    });

    expect(marks()).toHaveLength(3);
    await fire(legendButtons()[0], 'click');

    // 被隐藏的数据项从扇区里消失，但后续项的下标不重排。
    expect(marks()).toHaveLength(2);
    expect(marks().map((mark) => mark.getAttribute('data-key'))).toEqual(['0-1', '0-2']);
    // 图例项必须保留：它要是消失了，用户就没法再点回来
    expect(legendButtons().map((button) => button.textContent)).toEqual(['苹果', '梨', '桃']);
    expect(legendButtons()[0].hasAttribute('data-hidden')).toBe(true);

    // 再点一次恢复
    await fire(legendButtons()[0], 'click');
    expect(marks()).toHaveLength(3);
  });

  it('高亮时同分类之外的图形淡化', async () => {
    mountChart({
      series: [
        { name: 'A', data: [10, 20] },
        { name: 'B', data: [5, 15] },
      ],
    });

    // 渲染顺序是「系列优先」：A0 A1 B0 B1。同分类（dataIndex=0）的是 A0 与 B0。
    await fire(marks()[0], 'pointerenter');
    expect(marks()[0].hasAttribute('data-muted')).toBe(false);
    expect(marks()[1].hasAttribute('data-muted')).toBe(true);
    expect(marks()[2].hasAttribute('data-muted')).toBe(false);
    expect(marks()[3].hasAttribute('data-muted')).toBe(true);
  });

  it('键盘：方向键移动焦点，Enter 锁定，Escape 解除', async () => {
    mountChart({ series });

    marks()[0].focus();
    await press('ArrowRight');
    expect(document.activeElement).toBe(marks()[1]);

    await press('End');
    expect(document.activeElement).toBe(marks()[2]);

    // 两端不循环
    await press('ArrowRight');
    expect(document.activeElement).toBe(marks()[2]);
    await press('Home');
    expect(document.activeElement).toBe(marks()[0]);

    await press('Enter');
    expect(marks()[0].hasAttribute('data-selected')).toBe(true);

    await press('Escape');
    expect(marks()[0].hasAttribute('data-selected')).toBe(false);
  });

  it('loading 覆盖空态并给出文案', () => {
    mountChart({ series: [], loading: true });
    expect(part('loading')!.textContent).toBe('加载中');
    expect(part('empty')).toBeNull();
    expect(document.querySelector('.animal-chart')!.hasAttribute('data-loading')).toBe(true);
  });

  it('自定义 emptyText', () => {
    mountChart({ series: [], emptyText: '还没有数据' });
    expect(part('empty')!.textContent).toBe('还没有数据');
    expect(document.querySelector('.animal-chart')!.hasAttribute('data-empty')).toBe(true);
  });

  it('未移植的类型给出明确提示', () => {
    mountChart({ type: 'unknown' as never, series });
    const root = document.querySelector('.animal-chart')!;
    expect(root.hasAttribute('data-empty')).toBe(true);
    expect(part('empty')!.textContent).toBe('该图表类型尚未移植：unknown');
    expect(marks()).toHaveLength(0);
    expect(part('svg')).toBeNull();
  });

  it('valueFormatter 作用于刻度、提示与标签', () => {
    mountChart({ series, showLabels: true, valueFormatter: (value: number) => `${value}%` });
    expect(document.querySelector('[data-part="value-label"]')!.textContent).toBe('10%');
    // 轴标签里既有数值刻度也有分类标签，只有刻度走 valueFormatter
    const axisTexts = Array.from(part('axis-label')!.querySelectorAll('text')).map(
      (node) => node.textContent ?? '',
    );
    expect(axisTexts.some((text) => text.endsWith('%'))).toBe(true);
  });

  it('stacked：同分类的柱子上下相接', () => {
    mountChart({
      stacked: true,
      series: [
        { name: 'A', data: [10] },
        { name: 'B', data: [10] },
      ],
    });

    const [first, second] = marks().map((mark) => mark.querySelector('rect')!);
    const firstY = Number(first.getAttribute('y'));
    const firstH = Number(first.getAttribute('height'));
    const secondY = Number(second.getAttribute('y'));
    // B 的下边界就是 A 的上边界
    expect(secondY + Number(second.getAttribute('height'))).toBeCloseTo(firstY);
    expect(firstH).toBeGreaterThan(0);
  });

  it('smooth：折线路径含三次曲线命令', () => {
    mountChart({ type: 'line', series, smooth: true });
    // 第一个 path 现在是背景网格线（直线），折线在 mark 之前的 layer 里
    expect(document.querySelectorAll('[data-role="grid"]').length).toBeGreaterThan(0);
    const paths = Array.from(document.querySelectorAll('svg path')).map(
      (path) => path.getAttribute('d') ?? '',
    );
    expect(paths.some((d) => d.includes('C'))).toBe(true);
  });
});

/** 轴标签组里的文字（刻度在前、分类 / 数值横轴标签在后）。 */
const axisTexts = () =>
  Array.from(part('axis-label')?.querySelectorAll('text') ?? []).map(
    (node) => node.textContent ?? '',
  );

/** 数值横轴的 5 个标签永远排在轴标签组末尾。 */
const xAxisTexts = () => axisTexts().slice(-5);

describe('Chart — 装饰层', () => {
  it('背景网格是 data-role=grid 的虚线路径，不再是 line', () => {
    mountChart({ series });

    const grid = Array.from(document.querySelectorAll('[data-role="grid"]'));
    expect(grid.length).toBeGreaterThan(0);
    // 虚线来自 core 的几何描述（dash），不是样式层猜的
    expect(grid[0].getAttribute('stroke-dasharray')).toBe('3 6');
    expect(grid[0].tagName.toLowerCase()).toBe('path');
    expect(part('background')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('跨零时零基线在背景组里带 data-role=zero', () => {
    mountChart({ series: [{ name: '增减', data: [-5, 10] }] });

    expect(part('background')).not.toBeNull();
    expect(part('background')!.querySelectorAll('[data-role="zero"]')).toHaveLength(1);
  });
});

describe('Chart — 极坐标类型', () => {
  it('ring：3 个扇区，中心写下合计', () => {
    mountChart({
      type: 'ring',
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

    expect(marks()).toHaveLength(3);
    expect(part('background')!.textContent).toContain('合计');
    expect(part('background')!.textContent).toContain('4');
    // 中心文字的角色映射成 data-role，样式层据此上色
    const caption = part('background')!.querySelector('[data-role="axis-label"]');
    expect(caption!.textContent).toBe('合计');
  });

  it('rose：等角 3 个扇区', () => {
    mountChart({
      type: 'rose',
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

    expect(marks()).toHaveLength(3);
    for (const mark of marks()) {
      expect(mark.querySelector('path')).not.toBeNull();
    }
  });

  it('radar：4 维 × 2 系列 = 8 个点，背景有网格多边形', () => {
    mountChart({
      type: 'radar',
      categories: ['速度', '力量', '耐力', '技巧'],
      series: [
        { name: '甲', data: [8, 6, 4, 7] },
        { name: '乙', data: [5, 9, 7, 3] },
      ],
    });

    expect(marks()).toHaveLength(8);
    const polygons = part('background')!.querySelectorAll('polygon');
    expect(polygons.length).toBeGreaterThanOrEqual(4);
    expect(polygons[0].getAttribute('data-role')).toBe('grid');
    // 维度名也在背景里（轴标签角色）
    expect(part('background')!.textContent).toContain('速度');
  });

  it('arcbar：每个系列一条弧，中心写出读数', () => {
    mountChart({
      type: 'arcbar',
      min: 0,
      max: 100,
      series: [
        { name: '完成率', data: [75] },
        { name: '准时率', data: [40] },
      ],
    });

    expect(marks()).toHaveLength(2);
    expect(marks()[0].textContent).toContain('75');
    expect(marks()[0].textContent).toContain('完成率');
    expect(marks()[1].textContent).toContain('40');
    // 轨道在背景层
    expect(part('background')!.querySelectorAll('[data-role="track"]')).toHaveLength(2);
  });

  it('gauge：1 个数据图形，九条刻度线', () => {
    mountChart({
      type: 'gauge',
      min: 0,
      max: 100,
      series: [{ name: '当前', data: [60] }],
    });

    expect(marks()).toHaveLength(1);
    expect(document.querySelectorAll('[data-role="axis"]')).toHaveLength(9);
    expect(document.querySelectorAll('[data-role="needle"]')).toHaveLength(1);
    expect(marks()[0].textContent).toContain('60');
  });
});

describe('Chart — 特殊类型', () => {
  it('funnel：每个阶段一个梯形加阶段文字', () => {
    mountChart({
      type: 'funnel',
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
    });

    expect(marks()).toHaveLength(3);
    for (const mark of marks()) {
      expect(mark.querySelector('path')).not.toBeNull();
      expect(mark.querySelector('text')).not.toBeNull();
    }
    expect(marks()[0].textContent).toContain('曝光');
  });

  it('word：每个词一个 text 图形', () => {
    mountChart({
      type: 'word',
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
    });

    expect(marks()).toHaveLength(4);
    for (const mark of marks()) {
      expect(mark.querySelector('text')).not.toBeNull();
      expect(mark.querySelector('rect')).toBeNull();
    }
    expect(marks().map((mark) => mark.textContent)).toEqual(['岛屿', '动物', '森林', '海风']);
  });

  it('map：有数据的区域是 mark，没数据的区域留在背景', () => {
    mountChart({
      type: 'map',
      regions: [
        {
          name: '北岛',
          polygons: [
            [
              [0, 0],
              [2, 0],
              [2, 2],
              [0, 2],
            ],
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
            ],
          ],
        },
      ],
      series: [{ name: '人口', data: [{ name: '北岛', value: 10 }] }],
    });

    expect(marks()).toHaveLength(1);
    expect(marks()[0].querySelector('path')).not.toBeNull();
    // 南岛没有数据仍然要画：背景里有一条轮廓
    expect(part('background')!.querySelectorAll('path')).toHaveLength(1);
  });
});

describe('Chart — 扩展的笛卡尔类型', () => {
  it('candle：影线是路径，实体是矩形', () => {
    mountChart({
      type: 'candle',
      series: [
        {
          name: '股价',
          data: [
            { name: '周一', open: 10, close: 14, low: 8, high: 16 },
            { name: '周二', open: 14, close: 11, low: 9, high: 15 },
          ],
        },
      ],
    });

    expect(marks()).toHaveLength(2);
    for (const mark of marks()) {
      expect(mark.querySelector('path')).not.toBeNull();
      expect(mark.querySelector('rect')).not.toBeNull();
    }
  });

  it('scatter：数值横轴按真实 x 排布', () => {
    mountChart({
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
    });

    expect(marks()).toHaveLength(3);
    for (const mark of marks()) {
      expect(mark.querySelector('circle')).not.toBeNull();
    }
    expect(xAxisTexts()).toEqual(['0', '2.25', '4.5', '6.75', '9']);
  });

  it('bubble：半径随权重变化', () => {
    mountChart({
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
    });

    expect(marks()).toHaveLength(2);
    const radiusOf = (mark: Element) => Number(mark.querySelector('circle')!.getAttribute('r'));
    expect(radiusOf(marks()[1])).toBeCloseTo(radiusOf(marks()[0]) * 2, 5);
    expect(xAxisTexts()).toEqual(['1', '1.25', '1.5', '1.75', '2']);
  });

  it('time：整段路径加逐点圆点，横轴显示时间戳', () => {
    mountChart({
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
    });

    expect(marks()).toHaveLength(3);
    for (const mark of marks()) {
      expect(mark.querySelector('circle')).not.toBeNull();
    }
    expect(xAxisTexts()).toEqual(['0', '45000', '90000', '135000', '180000']);
  });

  it('mix：柱系列出矩形，线系列出圆点', () => {
    mountChart({
      type: 'mix',
      series: [
        { name: '销量', type: 'column', data: [10, 20, 30] },
        { name: '趋势', type: 'line', data: [12, 18, 28] },
      ],
    });

    expect(marks()).toHaveLength(6);
    expect(marks().filter((mark) => mark.querySelector('rect') !== null)).toHaveLength(3);
    expect(marks().filter((mark) => mark.querySelector('circle') !== null)).toHaveLength(3);
  });

  it('mount：每个点一条闭合的钟形路径', () => {
    mountChart({ type: 'mount', series: [{ name: '峰', data: [10, 20] }] });

    expect(marks()).toHaveLength(2);
    for (const mark of marks()) {
      const path = mark.querySelector('path');
      expect(path).not.toBeNull();
      expect(path!.getAttribute('d')!.endsWith('Z')).toBe(true);
    }
  });
});

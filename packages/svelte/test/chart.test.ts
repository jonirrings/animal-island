import { fireEvent, render } from '@testing-library/svelte';
import { beforeAll, describe, expect, it, vi } from 'vite-plus/test';

import { Chart } from '../src/chart/index.js';
import type { ChartProps } from '../src/chart/index.js';

const marks = () => Array.from(document.querySelectorAll<SVGElement>('[data-mark]'));
const part = (name: string) => document.querySelector<HTMLElement>(`[data-part="${name}"]`);
const svgPart = (name: string) => document.querySelector<SVGElement>(`[data-part="${name}"]`);
const legendButtons = () =>
  Array.from(document.querySelectorAll<HTMLButtonElement>('[data-part="legend-item"]'));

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

/** jsdom 没有布局，宽度必须显式传；未显式给的用例统一用 400。 */
const mount = (props: Record<string, unknown> = {}) =>
  render(Chart, { props: { width: 400, ...props } as unknown as ChartProps });

describe('Chart', () => {
  it('渲染 root 的 type 修饰符与标题', () => {
    mount({ type: 'column', series, title: '月度访问' });

    const root = document.querySelector('.animal-chart')!;
    expect(root.className).toBe('animal-chart animal-chart--column');
    expect(root.getAttribute('role')).toBe('figure');
    expect(part('title')!.textContent).toBe('月度访问');
  });

  it('description 渲染在标题下方', () => {
    mount({ series, title: '标题', description: '说明' });
    expect(part('description')!.textContent).toBe('说明');
  });

  it('column：每个数据点一个矩形', () => {
    mount({ series });

    expect(marks()).toHaveLength(3);
    for (const mark of marks()) {
      expect(mark.querySelector('rect')).not.toBeNull();
    }
    // 数值大的柱子更高
    const heights = marks().map((mark) =>
      Number(mark.querySelector('rect')!.getAttribute('height')),
    );
    expect(heights[0]).toBeLessThan(heights[1]);
    expect(heights[1]).toBeLessThan(heights[2]);
  });

  it('bar：plot 带 data-horizontal，图形仍是矩形', () => {
    mount({ type: 'bar', series });
    expect(part('plot')!.hasAttribute('data-horizontal')).toBe(true);
    expect(marks()).toHaveLength(3);
  });

  it('line：整条路径 + 逐点圆点', () => {
    mount({ type: 'line', series });
    expect(document.querySelectorAll('svg path').length).toBeGreaterThan(0);
    for (const mark of marks()) {
      expect(mark.querySelector('circle')).not.toBeNull();
    }
  });

  it('area：多一条带透明度的闭合路径', () => {
    mount({ type: 'area', series });
    const paths = Array.from(document.querySelectorAll('svg path'));
    expect(paths.some((path) => path.getAttribute('fill-opacity') === '0.18')).toBe(true);
  });

  it('pie：扇区 + 按数据项出图例', () => {
    mount({
      type: 'pie',
      series: [
        { name: '占比', data: [{ name: '苹果', value: 1 }, { name: '梨', value: 3 }] },
      ],
    });

    expect(marks()).toHaveLength(2);
    expect(legendButtons().map((button) => button.textContent)).toEqual(['苹果', '梨']);
  });

  it('刻度与分类标签成对出现，showAxes=false 时都没有', () => {
    const first = mount({ series, categories: ['一月', '二月', '三月'] });
    expect(part('axis-label')!.querySelectorAll('text').length).toBeGreaterThan(3);
    first.unmount();

    mount({ series, showAxes: false });
    expect(part('background')).toBeNull();
    expect(part('axis-label')).toBeNull();
  });

  it('showLabels 在图形上标数值', () => {
    mount({ series, showLabels: true });
    const labels = Array.from(document.querySelectorAll('[data-part="value-label"]'));
    expect(labels).toHaveLength(3);
    expect(labels[0].textContent).toBe('10');
  });

  it('aria-label 给出系列名、分类名与数值', () => {
    mount({ series, categories: ['一月', '二月', '三月'] });
    expect(marks()[0].getAttribute('aria-label')).toBe('访问量 一月 10');
    expect(marks()[0].getAttribute('role')).toBe('img');
    expect(marks()[0].getAttribute('tabindex')).toBe('0');
  });

  it('悬停显示提示，同分类聚合全部系列', async () => {
    mount({
      series: [
        { name: 'A', data: [10, 20] },
        { name: 'B', data: [5, 15] },
      ],
      categories: ['一月', '二月'],
    });

    await fireEvent.pointerEnter(marks()[0]);
    expect(part('tooltip')).not.toBeNull();
    expect(part('tooltip-title')!.textContent).toBe('一月');
    expect(document.querySelectorAll('[data-part="tooltip-item"]')).toHaveLength(2);

    await fireEvent.pointerLeave(marks()[0]);
    expect(part('tooltip')).toBeNull();
  });

  it('tooltip=false 时不显示提示', async () => {
    mount({ series, tooltip: false });
    await fireEvent.pointerEnter(marks()[0]);
    expect(part('tooltip')).toBeNull();
  });

  it('十字准线跟随活动图形，tooltip.crosshair=false 时不画', async () => {
    const first = mount({ series });
    await fireEvent.pointerEnter(marks()[1]);
    expect(part('crosshair')).not.toBeNull();
    // 线画在活动列上
    expect(Number(part('crosshair')!.getAttribute('x1'))).toBeCloseTo(
      Number(marks()[1].querySelector('rect')!.getAttribute('x')) +
        Number(marks()[1].querySelector('rect')!.getAttribute('width')) / 2,
    );
    first.unmount();

    mount({ series, tooltip: { crosshair: false } });
    await fireEvent.pointerEnter(marks()[0]);
    expect(part('crosshair')).toBeNull();
  });

  it('点击图形锁定读数，再次点击解除', async () => {
    const onDatumClick = vi.fn();
    mount({ series, categories: ['一月', '二月', '三月'], onDatumClick });

    await fireEvent.click(marks()[1]);
    expect(marks()[1].hasAttribute('data-selected')).toBe(true);
    expect(onDatumClick).toHaveBeenCalledWith(
      expect.objectContaining({ name: '二月', value: 20, seriesName: '访问量' }),
    );

    // 锁定后移开指针，提示仍在
    await fireEvent.pointerLeave(marks()[1]);
    expect(part('tooltip')!.textContent).toContain('二月');

    await fireEvent.click(marks()[1]);
    expect(marks()[1].hasAttribute('data-selected')).toBe(false);
  });

  it('selectable=false 时点击不锁定', async () => {
    mount({ series, selectable: false });
    await fireEvent.click(marks()[0]);
    expect(marks()[0].hasAttribute('data-selected')).toBe(false);
  });

  it('图例点击隐藏该系列，图形随之消失；再点恢复', async () => {
    mount({
      series: [
        { name: 'A', data: [10] },
        { name: 'B', data: [20] },
      ],
    });

    expect(marks()).toHaveLength(2);
    await fireEvent.click(legendButtons()[1]);

    expect(legendButtons()[1].hasAttribute('data-hidden')).toBe(true);
    expect(legendButtons()[1].getAttribute('aria-pressed')).toBe('false');
    // 隐藏后只剩一个系列
    expect(marks()).toHaveLength(1);

    await fireEvent.click(legendButtons()[1]);
    expect(marks()).toHaveLength(2);
  });

  it('全部隐藏时显示空态', async () => {
    mount({ series });
    await fireEvent.click(legendButtons()[0]);
    expect(part('empty')).not.toBeNull();
    expect(part('empty')!.textContent).toBe('暂无数据');
  });

  it('高亮时同分类之外的图形淡化', async () => {
    mount({
      series: [
        { name: 'A', data: [10, 20] },
        { name: 'B', data: [5, 15] },
      ],
    });

    // 渲染顺序是「系列优先」：A0 A1 B0 B1。同分类（dataIndex=0）的是 A0 与 B0。
    await fireEvent.pointerEnter(marks()[0]);
    expect(marks()[0].hasAttribute('data-muted')).toBe(false);
    expect(marks()[1].hasAttribute('data-muted')).toBe(true);
    expect(marks()[2].hasAttribute('data-muted')).toBe(false);
    expect(marks()[3].hasAttribute('data-muted')).toBe(true);
  });

  it('键盘：方向键移动焦点，Enter 锁定，Escape 解除', async () => {
    mount({ series });
    const svg = svgPart('svg')!;

    marks()[0].focus();
    await fireEvent.keyDown(svg, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(marks()[1]);

    await fireEvent.keyDown(svg, { key: 'End' });
    expect(document.activeElement).toBe(marks()[2]);

    // 两端不循环
    await fireEvent.keyDown(svg, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(marks()[2]);
    await fireEvent.keyDown(svg, { key: 'Home' });
    expect(document.activeElement).toBe(marks()[0]);

    await fireEvent.keyDown(svg, { key: 'Enter' });
    expect(marks()[0].hasAttribute('data-selected')).toBe(true);

    await fireEvent.keyDown(svg, { key: 'Escape' });
    expect(marks()[0].hasAttribute('data-selected')).toBe(false);
  });

  it('loading 覆盖空态并给出文案', () => {
    mount({ series: [], loading: true });
    expect(part('loading')!.textContent).toBe('加载中');
    expect(part('empty')).toBeNull();
  });

  it('自定义 emptyText', () => {
    mount({ series: [], emptyText: '还没有数据' });
    expect(part('empty')!.textContent).toBe('还没有数据');
  });

  it('未知类型给出明确提示，不画错误的图', () => {
    mount({ type: 'unknown' as never, series });
    const root = document.querySelector('.animal-chart')!;
    expect(root.hasAttribute('data-empty')).toBe(true);
    expect(part('empty')!.textContent).toBe('该图表类型尚未移植：unknown');
    expect(marks()).toHaveLength(0);
  });

  it('valueFormatter 作用于刻度、提示与标签', () => {
    mount({ series, showLabels: true, valueFormatter: (value: number) => `${value}%` });
    expect(document.querySelector('[data-part="value-label"]')!.textContent).toBe('10%');
    // 轴标签里既有数值刻度也有分类标签，只有刻度走 valueFormatter
    const axisTexts = Array.from(part('axis-label')!.querySelectorAll('text')).map(
      (node) => node.textContent ?? '',
    );
    expect(axisTexts.some((text) => text.endsWith('%'))).toBe(true);
  });

  it('stacked：同分类的柱子上下相接', () => {
    mount({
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
    mount({ type: 'line', series, smooth: true });
    // 第一个 path 现在是背景网格线（直线），折线在 mark 之前的 layer 里
    expect(document.querySelectorAll('[data-role="grid"]').length).toBeGreaterThan(0);
    const paths = Array.from(document.querySelectorAll('svg path')).map(
      (path) => path.getAttribute('d') ?? '',
    );
    expect(paths.some((d) => d.includes('C'))).toBe(true);
  });

  it('宽度为 0 时不渲染 svg', () => {
    mount({ series, width: 0 });
    expect(part('svg')).toBeNull();
  });

  it('root 无障碍名：ariaLabel 优先，其次字符串标题，最后默认文案', () => {
    const root = () => document.querySelector('.animal-chart')!;

    const first = mount({ series, title: '标题', ariaLabel: '自定义' });
    expect(root().getAttribute('aria-label')).toBe('自定义');
    first.unmount();

    const second = mount({ series, title: '标题' });
    expect(root().getAttribute('aria-label')).toBe('标题');
    second.unmount();

    mount({ series });
    expect(root().getAttribute('aria-label')).toBe('统计图');
  });

  it('svg 的 pointerleave 清空提示', async () => {
    mount({ series });
    await fireEvent.pointerEnter(marks()[0]);
    expect(part('tooltip')).not.toBeNull();

    await fireEvent.pointerLeave(svgPart('svg')!);
    expect(part('tooltip')).toBeNull();
  });

  /**
   * 与 React 版一致：饼图的图例项被隐藏后，core 的 chartLegend 会按已经掩掉该项的
   * 数据重算，因此该图例项本身也消失（见报告的风险项）。
   */
  it('pie：隐藏数据项后按剩余项重算', async () => {
    mount({
      type: 'pie',
      series: [
        {
          name: '占比',
          data: [
            { name: '苹果', value: 1 },
            { name: '梨', value: 3 },
            { name: '桃', value: 4 },
          ],
        },
      ],
    });

    expect(marks()).toHaveLength(3);
    await fireEvent.click(legendButtons()[1]);
    expect(marks()).toHaveLength(2);
    // 图例项必须保留：它要是消失了，用户就没法再点回来
    expect(legendButtons()).toHaveLength(3);
    expect(legendButtons()[1].hasAttribute('data-hidden')).toBe(true);

    // 再点一次恢复
    await fireEvent.click(legendButtons()[1]);
    expect(marks()).toHaveLength(3);
  });

  /** 19 种类型：每种至少一条渲染用例。 */
  describe('新移植的类型', () => {
    it('ring：中心显示合计', () => {
      mount({
        type: 'ring',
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
      expect(part('background')).not.toBeNull();
      expect(part('background')!.textContent).toContain('合计');
    });

    it('rose：每个数据项一个扇区', () => {
      mount({
        type: 'rose',
        series: [
          {
            name: '销量',
            data: [
              { name: 'A', value: 3 },
              { name: 'B', value: 2 },
              { name: 'C', value: 1 },
            ],
          },
        ],
      });

      expect(marks()).toHaveLength(3);
      for (const mark of marks()) {
        expect(mark.querySelector('path')).not.toBeNull();
      }
    });

    it('radar：8 个 mark，背景至少四层多边形网格', () => {
      mount({
        type: 'radar',
        categories: ['力量', '速度', '耐力', '智力', '敏捷', '防御', '幸运', '技巧'],
        series: [{ name: '能力', data: [80, 70, 90, 60, 85, 75, 65, 95] }],
      });

      expect(marks()).toHaveLength(8);
      const background = part('background')!;
      expect(background.querySelectorAll('polygon').length).toBeGreaterThanOrEqual(4);
      // 每个维度一个轴名
      expect(background.querySelectorAll('text')).toHaveLength(8);
    });

    it('arcbar：每个系列一条弧', () => {
      mount({
        type: 'arcbar',
        series: [
          { name: 'A', data: [30] },
          { name: 'B', data: [70] },
        ],
      });

      expect(marks()).toHaveLength(2);
      expect(part('background')!.querySelectorAll('[data-role="track"]')).toHaveLength(2);
    });

    it('gauge：一个 mark，背景九条刻度', () => {
      mount({ type: 'gauge', series: [{ name: '完成率', data: [72] }] });

      expect(marks()).toHaveLength(1);
      const background = part('background')!;
      expect(background.querySelectorAll('[data-role="axis"]')).toHaveLength(9);
      expect(background.querySelector('[data-role="track"]')).not.toBeNull();
      expect(marks()[0].querySelector('[data-role="needle"]')).not.toBeNull();
      // 读数和系列名都是 mark 的 extra
      expect(marks()[0].querySelectorAll('text').length).toBeGreaterThanOrEqual(2);
    });

    it('funnel：每个阶段一个图形，并带阶段名', () => {
      mount({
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
    });

    it('word：每个词是一个 text', () => {
      mount({
        type: 'word',
        series: [
          {
            name: '词频',
            data: [
              { name: '苹果', value: 10 },
              { name: '梨', value: 8 },
              { name: '桃', value: 6 },
              { name: '香蕉', value: 4 },
            ],
          },
        ],
      });

      expect(marks()).toHaveLength(4);
      for (const mark of marks()) {
        expect(mark.querySelector('text')).not.toBeNull();
        expect(mark.querySelector('path')).toBeNull();
      }
    });

    it('map：轮廓投影成路径，有数据的区域成为 mark', () => {
      mount({
        type: 'map',
        regions: [
          { name: '北区', polygons: [[[0, 0], [10, 0], [10, 10], [0, 10]]] },
          { name: '南区', polygons: [[[12, 0], [20, 0], [20, 8], [12, 8]]] },
        ],
        series: [{ name: '销量', data: [{ name: '北区', value: 12 }] }],
      });

      expect(marks()).toHaveLength(1);
      // 没有数据的区域仍画在背景里
      expect(part('background')!.querySelectorAll('path')).toHaveLength(1);
      expect(marks()[0].querySelector('path')!.getAttribute('d')).toMatch(/Z$/);
    });

    it('candle：影线 + 实体，每个 mark 都有 rect', () => {
      mount({
        type: 'candle',
        series: [
          {
            name: '股价',
            data: [
              { open: 10, close: 12, low: 9, high: 13 },
              { open: 12, close: 11, low: 10, high: 14 },
            ],
          },
        ],
      });

      expect(marks()).toHaveLength(2);
      for (const mark of marks()) {
        expect(mark.querySelector('rect')).not.toBeNull();
        expect(mark.querySelector('path')).not.toBeNull();
      }
    });

    it('scatter：每个点一个圆', () => {
      mount({
        type: 'scatter',
        series: [
          {
            name: '点',
            data: [
              { name: 'a', x: 1, y: 2 },
              { name: 'b', x: 2, y: 5 },
              { name: 'c', x: 3, y: 3 },
            ],
          },
        ],
      });

      expect(marks()).toHaveLength(3);
      for (const mark of marks()) {
        expect(mark.querySelector('circle')).not.toBeNull();
      }
    });

    it('bubble：圆的面积随权重增大', () => {
      mount({
        type: 'bubble',
        series: [
          {
            name: '气泡',
            data: [
              { name: '小', x: 1, y: 2, size: 10 },
              { name: '大', x: 2, y: 5, size: 40 },
            ],
          },
        ],
      });

      expect(marks()).toHaveLength(2);
      const radii = marks().map((mark) => Number(mark.querySelector('circle')!.getAttribute('r')));
      expect(radii[0]).toBeLessThan(radii[1]);
    });

    it('time：数值横轴，每个点一个圆', () => {
      mount({
        type: 'time',
        series: [
          {
            name: '流量',
            data: [
              { x: 0, y: 10 },
              { x: 3_600_000, y: 20 },
              { x: 7_200_000, y: 15 },
            ],
          },
        ],
      });

      expect(marks()).toHaveLength(3);
      const centers = marks().map((mark) => Number(mark.querySelector('circle')!.getAttribute('cx')));
      expect(centers[0]).toBeLessThan(centers[1]);
      expect(centers[1]).toBeLessThan(centers[2]);
    });

    it('mix：柱系列画 rect，线系列画 circle', () => {
      mount({
        type: 'mix',
        series: [
          { name: '柱', type: 'column', data: [10, 20, 30] },
          { name: '线', type: 'line', data: [15, 25, 20] },
        ],
      });

      expect(marks()).toHaveLength(6);
      expect(document.querySelectorAll('[data-mark] rect')).toHaveLength(3);
      expect(document.querySelectorAll('[data-mark] circle')).toHaveLength(3);
    });

    it('mount：山峰路径闭合', () => {
      mount({ type: 'mount', series: [{ name: '山', data: [10, 20, 15] }] });

      expect(marks()).toHaveLength(3);
      for (const mark of marks()) {
        expect(mark.querySelector('path')!.getAttribute('d')).toMatch(/Z$/);
      }
    });
  });
});

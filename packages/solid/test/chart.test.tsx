import { beforeAll, describe, expect, it, vi } from 'vite-plus/test';

import { Chart } from '../src/chart/index.js';
import { click, flush, keydown, mount } from './helpers.js';

const marks = (): SVGGElement[] =>
  Array.from(document.querySelectorAll<SVGGElement>('[data-mark]'));
const part = <T extends Element = HTMLElement>(name: string): T | null =>
  document.querySelector<T>(`[data-part="${name}"]`);
const legendButtons = (): HTMLElement[] =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-part="legend-item"]'));

/** jsdom 不派发 pointerenter / pointerleave，手工派发并冲刷更新队列。 */
const pointer = (element: Element, type: 'pointerenter' | 'pointerleave'): void => {
  element.dispatchEvent(new MouseEvent(type, { bubbles: type === 'pointerenter' }));
  flush();
};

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

describe('Chart', () => {
  it('渲染 root 的 type 修饰符与标题', () => {
    mount(() => <Chart type="column" series={series} title="月度访问" width={400} />);

    const root = document.querySelector('.animal-chart')!;
    expect(root.className).toBe('animal-chart animal-chart--column');
    expect(root.getAttribute('role')).toBe('figure');
    expect(part('title')!.textContent).toBe('月度访问');
  });

  it('description 渲染在标题下方', () => {
    mount(() => <Chart series={series} title="标题" description="说明" width={400} />);
    expect(part('description')!.textContent).toBe('说明');
  });

  it('column：每个数据点一个矩形', () => {
    mount(() => <Chart series={series} width={400} />);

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
    mount(() => <Chart type="bar" series={series} width={400} />);
    expect(part('plot')!.hasAttribute('data-horizontal')).toBe(true);
    expect(marks()).toHaveLength(3);
  });

  it('line：整条路径 + 逐点圆点', () => {
    mount(() => <Chart type="line" series={series} width={400} />);
    expect(document.querySelectorAll('svg path').length).toBeGreaterThan(0);
    for (const mark of marks()) {
      expect(mark.querySelector('circle')).not.toBeNull();
    }
  });

  it('area：多一条带透明度的闭合路径', () => {
    mount(() => <Chart type="area" series={series} width={400} />);
    const paths = Array.from(document.querySelectorAll('svg path'));
    expect(paths.some((path) => path.getAttribute('fill-opacity') === '0.18')).toBe(true);
  });

  it('pie：扇区 + 按数据项出图例', () => {
    mount(() => (
      <Chart
        type="pie"
        series={[{ name: '占比', data: [{ name: '苹果', value: 1 }, { name: '梨', value: 3 }] }]}
        width={400}
      />
    ));

    expect(marks()).toHaveLength(2);
    expect(legendButtons().map((button) => button.textContent)).toEqual(['苹果', '梨']);
  });

  it('刻度与分类标签成对出现，showAxes=false 时都没有', () => {
    const first = mount(() => (
      <Chart series={series} categories={['一月', '二月', '三月']} width={400} />
    ));
    expect(part('axis-label')!.querySelectorAll('text').length).toBeGreaterThan(3);
    // 网格线在装饰层里，虚线来自 core 的 dash
    const grid = part('background')!.querySelector('[data-role="grid"]')!;
    expect(grid.getAttribute('stroke-dasharray')).toBe('3 6');
    first.dispose();

    mount(() => <Chart series={series} showAxes={false} width={400} />);
    expect(part('background')).toBeNull();
    expect(part('axis-label')).toBeNull();
  });

  it('showLabels 在图形上标数值', () => {
    mount(() => <Chart series={series} showLabels width={400} />);
    const labels = Array.from(document.querySelectorAll('[data-part="value-label"]'));
    expect(labels).toHaveLength(3);
    expect(labels[0].textContent).toBe('10');
  });

  it('aria-label 给出系列名、分类名与数值', () => {
    mount(() => <Chart series={series} categories={['一月', '二月', '三月']} width={400} />);
    expect(marks()[0].getAttribute('aria-label')).toBe('访问量 一月 10');
    expect(marks()[0].getAttribute('role')).toBe('img');
    expect(marks()[0].getAttribute('tabindex')).toBe('0');
  });

  it('悬停显示提示，同分类聚合全部系列', () => {
    mount(() => (
      <Chart
        series={[
          { name: 'A', data: [10, 20] },
          { name: 'B', data: [5, 15] },
        ]}
        categories={['一月', '二月']}
        width={400}
      />
    ));

    pointer(marks()[0], 'pointerenter');
    expect(part('tooltip')).not.toBeNull();
    expect(part('tooltip-title')!.textContent).toBe('一月');
    expect(document.querySelectorAll('[data-part="tooltip-item"]')).toHaveLength(2);

    pointer(marks()[0], 'pointerleave');
    expect(part('tooltip')).toBeNull();
  });

  it('tooltip=false 时不显示提示', () => {
    mount(() => <Chart series={series} tooltip={false} width={400} />);
    pointer(marks()[0], 'pointerenter');
    expect(part('tooltip')).toBeNull();
  });

  it('十字准线跟随活动图形，tooltip.crosshair=false 时不画', () => {
    const first = mount(() => <Chart series={series} width={400} />);
    pointer(marks()[1], 'pointerenter');
    expect(part('crosshair')).not.toBeNull();
    // 线画在活动列上
    expect(Number(part('crosshair')!.getAttribute('x1'))).toBeCloseTo(
      Number(marks()[1].querySelector('rect')!.getAttribute('x')) +
        Number(marks()[1].querySelector('rect')!.getAttribute('width')) / 2,
    );
    first.dispose();

    mount(() => <Chart series={series} tooltip={{ crosshair: false }} width={400} />);
    pointer(marks()[0], 'pointerenter');
    expect(part('crosshair')).toBeNull();
  });

  it('点击图形锁定读数，再次点击解除', () => {
    const onDatumClick = vi.fn();
    mount(() => (
      <Chart
        series={series}
        categories={['一月', '二月', '三月']}
        onDatumClick={onDatumClick}
        width={400}
      />
    ));

    click(marks()[1]);
    expect(marks()[1].hasAttribute('data-selected')).toBe(true);
    expect(onDatumClick).toHaveBeenCalledWith(
      expect.objectContaining({ name: '二月', value: 20, seriesName: '访问量' }),
    );

    // 锁定后移开指针，提示仍在
    pointer(marks()[1], 'pointerleave');
    expect(part('tooltip')!.textContent).toContain('二月');

    click(marks()[1]);
    expect(marks()[1].hasAttribute('data-selected')).toBe(false);
  });

  it('selectable=false 时点击不锁定', () => {
    mount(() => <Chart series={series} selectable={false} width={400} />);
    click(marks()[0]);
    expect(marks()[0].hasAttribute('data-selected')).toBe(false);
  });

  it('图例点击隐藏该系列，图形随之消失；再点恢复', () => {
    mount(() => (
      <Chart
        series={[
          { name: 'A', data: [10] },
          { name: 'B', data: [20] },
        ]}
        width={400}
      />
    ));

    expect(marks()).toHaveLength(2);
    click(legendButtons()[1]);

    expect(legendButtons()[1].hasAttribute('data-hidden')).toBe(true);
    expect(legendButtons()[1].getAttribute('aria-pressed')).toBe('false');
    // 隐藏后只剩一个系列
    expect(marks()).toHaveLength(1);

    click(legendButtons()[1]);
    expect(marks()).toHaveLength(2);
  });

  it('全部隐藏时显示空态', () => {
    mount(() => <Chart series={series} width={400} />);
    click(legendButtons()[0]);
    expect(part('empty')).not.toBeNull();
    expect(part('empty')!.textContent).toBe('暂无数据');
  });

  it('高亮时同分类之外的图形淡化', () => {
    mount(() => (
      <Chart
        series={[
          { name: 'A', data: [10, 20] },
          { name: 'B', data: [5, 15] },
        ]}
        width={400}
      />
    ));

    // 渲染顺序是「系列优先」：A0 A1 B0 B1。同分类（dataIndex=0）的是 A0 与 B0。
    pointer(marks()[0], 'pointerenter');
    expect(marks()[0].hasAttribute('data-muted')).toBe(false);
    expect(marks()[1].hasAttribute('data-muted')).toBe(true);
    expect(marks()[2].hasAttribute('data-muted')).toBe(false);
    expect(marks()[3].hasAttribute('data-muted')).toBe(true);
  });

  it('键盘：方向键移动焦点，Enter 锁定，Escape 解除', () => {
    mount(() => <Chart series={series} width={400} />);
    const svg = part('svg')!;

    marks()[0].focus();
    keydown(svg, 'ArrowRight');
    expect(document.activeElement).toBe(marks()[1]);

    keydown(svg, 'End');
    expect(document.activeElement).toBe(marks()[2]);

    // 两端不循环
    keydown(svg, 'ArrowRight');
    expect(document.activeElement).toBe(marks()[2]);
    keydown(svg, 'Home');
    expect(document.activeElement).toBe(marks()[0]);

    keydown(svg, 'Enter');
    expect(marks()[0].hasAttribute('data-selected')).toBe(true);

    keydown(svg, 'Escape');
    expect(marks()[0].hasAttribute('data-selected')).toBe(false);
  });

  it('loading 覆盖空态并给出文案', () => {
    mount(() => <Chart series={[]} loading width={400} />);
    expect(part('loading')!.textContent).toBe('加载中');
    expect(part('empty')).toBeNull();
  });

  it('自定义 emptyText', () => {
    mount(() => <Chart series={[]} emptyText="还没有数据" width={400} />);
    expect(part('empty')!.textContent).toBe('还没有数据');
  });

  it('未移植的类型给出明确提示，不画错误的图', () => {
    mount(() => <Chart type={'unknown' as never} series={series} width={400} />);
    const root = document.querySelector('.animal-chart')!;
    expect(root.hasAttribute('data-empty')).toBe(true);
    expect(part('empty')!.textContent).toBe('该图表类型尚未移植：unknown');
    expect(marks()).toHaveLength(0);
  });

  it('valueFormatter 作用于刻度、提示与标签', () => {
    mount(() => (
      <Chart series={series} showLabels valueFormatter={(value) => `${value}%`} width={400} />
    ));
    expect(document.querySelector('[data-part="value-label"]')!.textContent).toBe('10%');
    // 轴标签里既有数值刻度也有分类标签，只有刻度走 valueFormatter
    const axisTexts = Array.from(part('axis-label')!.querySelectorAll('text')).map(
      (node) => node.textContent ?? '',
    );
    expect(axisTexts.some((text) => text.endsWith('%'))).toBe(true);
  });

  it('stacked：同分类的柱子上下相接', () => {
    mount(() => (
      <Chart
        stacked
        series={[
          { name: 'A', data: [10] },
          { name: 'B', data: [10] },
        ]}
        width={400}
      />
    ));

    const [first, second] = marks().map((mark) => mark.querySelector('rect')!);
    const firstY = Number(first.getAttribute('y'));
    const firstH = Number(first.getAttribute('height'));
    const secondY = Number(second.getAttribute('y'));
    // B 的下边界就是 A 的上边界
    expect(secondY + Number(second.getAttribute('height'))).toBeCloseTo(firstY);
    expect(firstH).toBeGreaterThan(0);
  });

  it('smooth：折线路径含三次曲线命令', () => {
    mount(() => <Chart type="line" series={series} smooth width={400} />);
    // 第一个 path 现在是背景网格线（直线），折线在 mark 之前的 layer 里
    expect(document.querySelectorAll('[data-role="grid"]').length).toBeGreaterThan(0);
    const paths = Array.from(document.querySelectorAll('svg path')).map(
      (path) => path.getAttribute('d') ?? '',
    );
    expect(paths.some((d) => d.includes('C'))).toBe(true);
  });

  it('ring：背景写出中心合计', () => {
    mount(() => (
      <Chart
        type="ring"
        series={[
          {
            name: '占比',
            data: [
              { name: '苹果', value: 2 },
              { name: '梨', value: 1 },
              { name: '桃', value: 1 },
            ],
          },
        ]}
        width={400}
      />
    ));

    expect(marks()).toHaveLength(3);
    const texts = Array.from(part('background')!.querySelectorAll('text')).map(
      (node) => node.textContent,
    );
    expect(texts).toEqual(['4', '合计']);
  });

  it('rose：等角扇区按数值缩放半径', () => {
    mount(() => (
      <Chart
        type="rose"
        series={[
          {
            name: '占比',
            data: [
              { name: '苹果', value: 4 },
              { name: '梨', value: 1 },
              { name: '桃', value: 1 },
            ],
          },
        ]}
        width={400}
      />
    ));

    expect(marks()).toHaveLength(3);
    for (const mark of marks()) {
      expect(mark.querySelector('path')!.getAttribute('d')).toContain('A');
    }
  });

  it('radar：系列多边形 + 四层网格', () => {
    mount(() => (
      <Chart
        type="radar"
        categories={['速度', '力量', '耐力', '技巧']}
        series={[
          { name: '甲', data: [8, 6, 4, 7] },
          { name: '乙', data: [5, 9, 7, 3] },
        ]}
        width={400}
        height={320}
      />
    ));

    expect(marks()).toHaveLength(8);
    expect(part('background')!.querySelectorAll('polygon').length).toBeGreaterThanOrEqual(4);
  });

  it('arcbar：每个系列一条弧，读数在中心', () => {
    mount(() => (
      <Chart
        type="arcbar"
        min={0}
        max={100}
        series={[
          { name: '完成率', data: [75] },
          { name: '准时率', data: [40] },
        ]}
        width={400}
        height={240}
      />
    ));

    expect(marks()).toHaveLength(2);
    const texts = marks().map((mark) =>
      Array.from(mark.querySelectorAll('text')).map((node) => node.textContent),
    );
    expect(texts[0]).toEqual(['75', '完成率']);
  });

  it('gauge：单系列读数 + 九条刻度线', () => {
    mount(() => (
      <Chart
        type="gauge"
        min={0}
        max={100}
        series={[{ name: '当前', data: [60] }]}
        width={400}
        height={240}
      />
    ));

    expect(marks()).toHaveLength(1);
    expect(document.querySelectorAll('[data-role="axis"]')).toHaveLength(9);
  });

  it('funnel：每个阶段一个梯形与文字', () => {
    mount(() => (
      <Chart
        type="funnel"
        series={[
          {
            name: '转化',
            data: [
              { name: '曝光', value: 100 },
              { name: '点击', value: 60 },
              { name: '下单', value: 20 },
            ],
          },
        ]}
        width={400}
      />
    ));

    expect(marks()).toHaveLength(3);
    for (const mark of marks()) {
      expect(mark.querySelector('path')).not.toBeNull();
      expect(mark.querySelector('text')).not.toBeNull();
    }
  });

  it('word：每个词一个 text 形状', () => {
    mount(() => (
      <Chart
        type="word"
        series={[
          {
            name: '词频',
            data: [
              { name: '岛屿', value: 100 },
              { name: '动物', value: 60 },
              { name: '森林', value: 30 },
              { name: '海风', value: 10 },
            ],
          },
        ]}
        width={400}
      />
    ));

    expect(marks()).toHaveLength(4);
    for (const mark of marks()) {
      expect(mark.querySelector('text')).not.toBeNull();
    }
  });

  it('map：有数据的区域成 mark，无数据区域进背景', () => {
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

    mount(() => (
      <Chart
        type="map"
        regions={regions}
        series={[{ name: '人口', data: [{ name: '北岛', value: 10 }] }]}
        width={400}
      />
    ));

    expect(marks()).toHaveLength(1);
    const emptyRegion = part('background')!.querySelector('path')!;
    expect(emptyRegion.getAttribute('d')!.endsWith('Z')).toBe(true);
  });

  it('candle：影线是 path，实体是 rect', () => {
    mount(() => (
      <Chart
        type="candle"
        series={[
          {
            name: '股价',
            data: [
              { name: '周一', open: 10, close: 14, low: 8, high: 16 },
              { name: '周二', open: 14, close: 11, low: 9, high: 15 },
            ],
          },
        ]}
        width={400}
      />
    ));

    expect(marks()).toHaveLength(2);
    for (const mark of marks()) {
      expect(mark.querySelector('rect')).not.toBeNull();
    }
  });

  it('scatter：数值横轴的散点', () => {
    mount(() => (
      <Chart
        type="scatter"
        series={[
          {
            name: '样本',
            data: [
              { x: 0, y: 1 },
              { x: 1, y: 2 },
              { x: 9, y: 3 },
            ],
          },
        ]}
        width={400}
      />
    ));

    expect(marks()).toHaveLength(3);
    for (const mark of marks()) {
      expect(mark.querySelector('circle')).not.toBeNull();
    }
  });

  it('bubble：半径按权重平方根缩放', () => {
    mount(() => (
      <Chart
        type="bubble"
        series={[
          {
            name: '样本',
            data: [
              { x: 1, y: 1, size: 1 },
              { x: 2, y: 2, size: 4 },
            ],
          },
        ]}
        width={400}
      />
    ));

    expect(marks()).toHaveLength(2);
    const radii = marks().map((mark) => Number(mark.querySelector('circle')!.getAttribute('r')));
    expect(radii[1] / radii[0]).toBeCloseTo(2, 5);
  });

  it('time：数值横轴的折线', () => {
    mount(() => (
      <Chart
        type="time"
        series={[
          {
            name: '负载',
            data: [
              { x: 0, y: 10 },
              { x: 60000, y: 30 },
              { x: 180000, y: 20 },
            ],
          },
        ]}
        width={400}
      />
    ));

    expect(marks()).toHaveLength(3);
    // 数据路径不带 data-role，装饰线都带
    const layer = Array.from(document.querySelectorAll('svg path')).find(
      (path) => !path.hasAttribute('data-role'),
    );
    expect(layer?.getAttribute('d')).toContain('L');
  });

  it('mix：柱系列 3 个矩形，线系列 3 个圆点', () => {
    mount(() => (
      <Chart
        type="mix"
        series={[
          { name: '销量', type: 'column', data: [10, 20, 30] },
          { name: '趋势', type: 'line', data: [12, 18, 28] },
        ]}
        width={400}
      />
    ));

    expect(marks()).toHaveLength(6);
    expect(document.querySelectorAll('[data-mark] rect')).toHaveLength(3);
    expect(document.querySelectorAll('[data-mark] circle')).toHaveLength(3);
  });

  it('mount：每个点是闭合的钟形路径', () => {
    mount(() => (
      <Chart type="mount" series={[{ name: '峰', data: [10, 20] }]} width={400} />
    ));

    expect(marks()).toHaveLength(2);
    for (const mark of marks()) {
      expect(mark.querySelector('path')!.getAttribute('d')!.endsWith('Z')).toBe(true);
    }
  });
});

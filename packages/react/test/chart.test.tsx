import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vite-plus/test';

import { Chart } from '../src/chart/Chart.js';

const marks = () => Array.from(document.querySelectorAll('[data-mark]'));
const part = (name: string) => document.querySelector<HTMLElement>(`[data-part="${name}"]`);
const legendButtons = () => Array.from(document.querySelectorAll('[data-part="legend-item"]'));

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
    render(<Chart type="column" series={series} title="月度访问" width={400} />);

    const root = document.querySelector('.animal-chart')!;
    expect(root.className).toBe('animal-chart animal-chart--column');
    expect(root.getAttribute('role')).toBe('figure');
    expect(part('title')!.textContent).toBe('月度访问');
  });

  it('description 渲染在标题下方', () => {
    render(<Chart series={series} title="标题" description="说明" width={400} />);
    expect(part('description')!.textContent).toBe('说明');
  });

  it('column：每个数据点一个矩形', () => {
    render(<Chart series={series} width={400} />);

    expect(marks()).toHaveLength(3);
    for (const mark of marks()) {
      expect(mark.querySelector('rect')).not.toBeNull();
    }
    // 数值大的柱子更高
    const heights = marks().map((mark) => Number(mark.querySelector('rect')!.getAttribute('height')));
    expect(heights[0]).toBeLessThan(heights[1]);
    expect(heights[1]).toBeLessThan(heights[2]);
  });

  it('bar：plot 带 data-horizontal，图形仍是矩形', () => {
    render(<Chart type="bar" series={series} width={400} />);
    expect(part('plot')!.hasAttribute('data-horizontal')).toBe(true);
    expect(marks()).toHaveLength(3);
  });

  it('line：整条路径 + 逐点圆点', () => {
    render(<Chart type="line" series={series} width={400} />);
    expect(document.querySelectorAll('svg path').length).toBeGreaterThan(0);
    for (const mark of marks()) {
      expect(mark.querySelector('circle')).not.toBeNull();
    }
  });

  it('area：多一条带透明度的闭合路径', () => {
    render(<Chart type="area" series={series} width={400} />);
    const paths = Array.from(document.querySelectorAll('svg path'));
    expect(paths.some((path) => path.getAttribute('fill-opacity') === '0.18')).toBe(true);
  });

  it('pie：扇区 + 按数据项出图例', () => {
    render(
      <Chart
        type="pie"
        series={[{ name: '占比', data: [{ name: '苹果', value: 1 }, { name: '梨', value: 3 }] }]}
        width={400}
      />,
    );

    expect(marks()).toHaveLength(2);
    expect(legendButtons().map((button) => button.textContent)).toEqual(['苹果', '梨']);
  });

  it('刻度与分类标签成对出现，showAxes=false 时都没有', () => {
    const { unmount } = render(<Chart series={series} categories={['一月', '二月', '三月']} width={400} />);
    expect(part('axis-label')!.querySelectorAll('text').length).toBeGreaterThan(3);
    unmount();

    render(<Chart series={series} showAxes={false} width={400} />);
    expect(part('grid')).toBeNull();
    expect(part('axis-label')).toBeNull();
  });

  it('showLabels 在图形上标数值', () => {
    render(<Chart series={series} showLabels width={400} />);
    const labels = Array.from(document.querySelectorAll('[data-part="value-label"]'));
    expect(labels).toHaveLength(3);
    expect(labels[0].textContent).toBe('10');
  });

  it('aria-label 给出系列名、分类名与数值', () => {
    render(<Chart series={series} categories={['一月', '二月', '三月']} width={400} />);
    expect(marks()[0].getAttribute('aria-label')).toBe('访问量 一月 10');
    expect(marks()[0].getAttribute('role')).toBe('img');
    expect(marks()[0].getAttribute('tabindex')).toBe('0');
  });

  it('悬停显示提示，同分类聚合全部系列', () => {
    render(
      <Chart
        series={[
          { name: 'A', data: [10, 20] },
          { name: 'B', data: [5, 15] },
        ]}
        categories={['一月', '二月']}
        width={400}
      />,
    );

    fireEvent.pointerEnter(marks()[0]);
    expect(part('tooltip')).not.toBeNull();
    expect(part('tooltip-title')!.textContent).toBe('一月');
    expect(document.querySelectorAll('[data-part="tooltip-item"]')).toHaveLength(2);

    fireEvent.pointerLeave(marks()[0]);
    expect(part('tooltip')).toBeNull();
  });

  it('tooltip=false 时不显示提示', () => {
    render(<Chart series={series} tooltip={false} width={400} />);
    fireEvent.pointerEnter(marks()[0]);
    expect(part('tooltip')).toBeNull();
  });

  it('十字准线跟随活动图形，tooltip.crosshair=false 时不画', () => {
    const { unmount } = render(<Chart series={series} width={400} />);
    fireEvent.pointerEnter(marks()[1]);
    expect(part('crosshair')).not.toBeNull();
    // 线画在活动列上
    expect(Number(part('crosshair')!.getAttribute('x1'))).toBeCloseTo(
      Number(marks()[1].querySelector('rect')!.getAttribute('x')) +
        Number(marks()[1].querySelector('rect')!.getAttribute('width')) / 2,
    );
    unmount();

    render(<Chart series={series} tooltip={{ crosshair: false }} width={400} />);
    fireEvent.pointerEnter(marks()[0]);
    expect(part('crosshair')).toBeNull();
  });

  it('点击图形锁定读数，再次点击解除', () => {
    const onDatumClick = vi.fn();
    render(<Chart series={series} categories={['一月', '二月', '三月']} onDatumClick={onDatumClick} width={400} />);

    fireEvent.click(marks()[1]);
    expect(marks()[1].hasAttribute('data-selected')).toBe(true);
    expect(onDatumClick).toHaveBeenCalledWith(
      expect.objectContaining({ name: '二月', value: 20, seriesName: '访问量' }),
    );

    // 锁定后移开指针，提示仍在
    fireEvent.pointerLeave(marks()[1]);
    expect(part('tooltip')!.textContent).toContain('二月');

    fireEvent.click(marks()[1]);
    expect(marks()[1].hasAttribute('data-selected')).toBe(false);
  });

  it('selectable=false 时点击不锁定', () => {
    render(<Chart series={series} selectable={false} width={400} />);
    fireEvent.click(marks()[0]);
    expect(marks()[0].hasAttribute('data-selected')).toBe(false);
  });

  it('图例点击隐藏该系列，图形随之消失；再点恢复', () => {
    render(
      <Chart
        series={[
          { name: 'A', data: [10] },
          { name: 'B', data: [20] },
        ]}
        width={400}
      />,
    );

    expect(marks()).toHaveLength(2);
    fireEvent.click(legendButtons()[1]);

    expect(legendButtons()[1].hasAttribute('data-hidden')).toBe(true);
    expect(legendButtons()[1].getAttribute('aria-pressed')).toBe('false');
    // 隐藏后只剩一个系列
    expect(marks()).toHaveLength(1);

    fireEvent.click(legendButtons()[1]);
    expect(marks()).toHaveLength(2);
  });

  it('全部隐藏时显示空态', () => {
    render(<Chart series={series} width={400} />);
    fireEvent.click(legendButtons()[0]);
    expect(part('empty')).not.toBeNull();
    expect(part('empty')!.textContent).toBe('暂无数据');
  });

  it('高亮时同分类之外的图形淡化', () => {
    render(
      <Chart
        series={[
          { name: 'A', data: [10, 20] },
          { name: 'B', data: [5, 15] },
        ]}
        width={400}
      />,
    );

    // 渲染顺序是「系列优先」：A0 A1 B0 B1。同分类（dataIndex=0）的是 A0 与 B0。
    fireEvent.pointerEnter(marks()[0]);
    expect(marks()[0].hasAttribute('data-muted')).toBe(false);
    expect(marks()[1].hasAttribute('data-muted')).toBe(true);
    expect(marks()[2].hasAttribute('data-muted')).toBe(false);
    expect(marks()[3].hasAttribute('data-muted')).toBe(true);
  });

  it('键盘：方向键移动焦点，Enter 锁定，Escape 解除', () => {
    render(<Chart series={series} width={400} />);
    const svg = part('svg')!;

    marks()[0].focus();
    fireEvent.keyDown(svg, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(marks()[1]);

    fireEvent.keyDown(svg, { key: 'End' });
    expect(document.activeElement).toBe(marks()[2]);

    // 两端不循环
    fireEvent.keyDown(svg, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(marks()[2]);
    fireEvent.keyDown(svg, { key: 'Home' });
    expect(document.activeElement).toBe(marks()[0]);

    fireEvent.keyDown(svg, { key: 'Enter' });
    expect(marks()[0].hasAttribute('data-selected')).toBe(true);

    fireEvent.keyDown(svg, { key: 'Escape' });
    expect(marks()[0].hasAttribute('data-selected')).toBe(false);
  });

  it('loading 覆盖空态并给出文案', () => {
    render(<Chart series={[]} loading width={400} />);
    expect(part('loading')!.textContent).toBe('加载中');
    expect(part('empty')).toBeNull();
  });

  it('自定义 emptyText', () => {
    render(<Chart series={[]} emptyText="还没有数据" width={400} />);
    expect(part('empty')!.textContent).toBe('还没有数据');
  });

  it('未知类型给出明确提示，不画错误的图', () => {
    render(<Chart type={'unknown' as never} series={series} width={400} />);
    const root = document.querySelector('.animal-chart')!;
    expect(root.hasAttribute('data-empty')).toBe(true);
    expect(part('empty')!.textContent).toBe('该图表类型尚未移植：unknown');
    expect(marks()).toHaveLength(0);
  });

  it('valueFormatter 作用于刻度、提示与标签', () => {
    render(
      <Chart
        series={series}
        showLabels
        valueFormatter={(value) => `${value}%`}
        width={400}
      />,
    );
    expect(document.querySelector('[data-part="value-label"]')!.textContent).toBe('10%');
    // 轴标签里既有数值刻度也有分类标签，只有刻度走 valueFormatter
    const axisTexts = Array.from(part('axis-label')!.querySelectorAll('text')).map(
      (node) => node.textContent ?? '',
    );
    expect(axisTexts.some((text) => text.endsWith('%'))).toBe(true);
  });

  it('stacked：同分类的柱子上下相接', () => {
    render(
      <Chart
        stacked
        series={[
          { name: 'A', data: [10] },
          { name: 'B', data: [10] },
        ]}
        width={400}
      />,
    );

    const [first, second] = marks().map((mark) => mark.querySelector('rect')!);
    const firstY = Number(first.getAttribute('y'));
    const firstH = Number(first.getAttribute('height'));
    const secondY = Number(second.getAttribute('y'));
    // B 的下边界就是 A 的上边界
    expect(secondY + Number(second.getAttribute('height'))).toBeCloseTo(firstY);
    expect(firstH).toBeGreaterThan(0);
  });

  it('smooth：折线路径含三次曲线命令', () => {
    render(<Chart type="line" series={series} smooth width={400} />);
    // 第一个 path 现在是背景网格线（直线），折线在 mark 之前的 layer 里
    const dashed = Array.from(document.querySelectorAll('[data-role="grid"]'));
    expect(dashed.length).toBeGreaterThan(0);
    const paths = Array.from(document.querySelectorAll('svg path')).map(
      (path) => path.getAttribute('d') ?? '',
    );
    expect(paths.some((d) => d.includes('C'))).toBe(true);
  });

describe('Chart — 极坐标与特殊族', () => {
  const sectors = [
    {
      name: '占比',
      data: [
        { name: '苹果', value: 1 },
        { name: '梨', value: 2 },
        { name: '桃', value: 1 },
      ],
    },
  ];

  it('ring：扇区 + 中心合计', () => {
    render(<Chart type="ring" series={sectors} width={400} />);
    expect(marks()).toHaveLength(3);
    expect(part('background')!.textContent).toContain('合计');
  });

  it('rose：等角扇区', () => {
    render(<Chart type="rose" series={sectors} width={400} />);
    expect(marks()).toHaveLength(3);
  });

  it('radar：网格多边形与两系列轮廓', () => {
    render(
      <Chart
        type="radar"
        categories={['速度', '力量', '耐力', '技巧']}
        series={[
          { name: '甲', data: [8, 6, 4, 7] },
          { name: '乙', data: [5, 9, 7, 3] },
        ]}
        width={400}
      />,
    );

    expect(marks()).toHaveLength(8);
    expect(part('background')!.querySelectorAll('polygon').length).toBeGreaterThanOrEqual(4);
  });

  it('arcbar：每系列一条弧，中心写读数', () => {
    render(
      <Chart
        type="arcbar"
        min={0}
        max={100}
        series={[
          { name: '完成率', data: [75] },
          { name: '准时率', data: [40] },
        ]}
        width={400}
      />,
    );

    expect(marks()).toHaveLength(2);
    expect(marks()[0].textContent).toContain('75');
    expect(marks()[1].textContent).toContain('40');
  });

  it('gauge：只取首个系列，八段刻度', () => {
    render(
      <Chart
        type="gauge"
        min={0}
        max={100}
        series={[
          { name: '当前', data: [60] },
          { name: '忽略', data: [90] },
        ]}
        width={400}
      />,
    );

    expect(marks()).toHaveLength(1);
    expect(marks()[0].textContent).toContain('60');
    expect(document.querySelectorAll('[data-role="axis"]')).toHaveLength(9);
  });

  it('funnel：阶段顺序保持，每段带名称与数值', () => {
    render(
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
      />,
    );

    expect(marks()).toHaveLength(3);
    expect(marks()[0].textContent).toContain('曝光');
    expect(marks()[2].textContent).toContain('下单');
  });

  it('word：每个词一个文本，字号随数值递减', () => {
    render(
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
      />,
    );

    expect(marks()).toHaveLength(4);
    const sizes = marks().map((mark) => Number(mark.querySelector('text')!.getAttribute('font-size')));
    expect(sizes[0]).toBeGreaterThan(sizes[3]);
  });

  it('map：有数据的区域成为图形，无数据的进背景', () => {
    render(
      <Chart
        type="map"
        regions={[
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
        ]}
        series={[
          {
            name: '人口',
            data: [
              { name: '北岛', value: 10 },
              { name: '南岛', value: 100 },
            ],
          },
        ]}
        width={400}
      />,
    );

    expect(marks()).toHaveLength(2);
    expect(marks()[0].getAttribute('aria-label')).toContain('北岛');
  });
});

describe('Chart — 笛卡尔扩展', () => {
  it('candle：影线 + 实体，涨跌两色', () => {
    render(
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
      />,
    );

    expect(marks()).toHaveLength(2);
    expect(marks()[0].querySelector('rect')).not.toBeNull();
    const strokes = marks().map((mark) => mark.querySelector('path')!.getAttribute('stroke'));
    expect(new Set(strokes).size).toBe(2);
  });

  it('scatter：数值横轴，间距反映真实 x 差', () => {
    render(
      <Chart
        type="scatter"
        series={[
          {
            name: '样本',
            data: [
              { x: 0, y: 1, name: 'a' },
              { x: 1, y: 2, name: 'b' },
              { x: 9, y: 3, name: 'c' },
            ],
          },
        ]}
        width={400}
      />,
    );

    const xs = marks().map((mark) =>
      Number(mark.querySelector('circle')!.getAttribute('cx')),
    );
    expect(xs[2] - xs[1]).toBeGreaterThan((xs[1] - xs[0]) * 5);
  });

  it('bubble：半径随权重平方根增长', () => {
    render(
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
      />,
    );

    const radii = marks().map((mark) => Number(mark.querySelector('circle')!.getAttribute('r')));
    expect(radii[1] / radii[0]).toBeCloseTo(2, 5);
  });

  it('time：折线连成整段路径', () => {
    render(
      <Chart
        type="time"
        series={[
          {
            name: '负载',
            data: [
              { x: 0, y: 10 },
              { x: 60_000, y: 30 },
              { x: 180_000, y: 20 },
            ],
          },
        ]}
        width={400}
      />,
    );

    expect(marks()).toHaveLength(3);
    const dashed = document.querySelectorAll('[data-role="grid"]');
    expect(dashed.length).toBeGreaterThan(0);
  });

  it('mix：柱系列与线系列并存', () => {
    render(
      <Chart
        type="mix"
        series={[
          { name: '销量', type: 'column', data: [10, 20, 30] },
          { name: '趋势', type: 'line', data: [12, 18, 28] },
        ]}
        width={400}
      />,
    );

    expect(marks().filter((mark) => mark.querySelector('rect'))).toHaveLength(3);
    expect(marks().filter((mark) => mark.querySelector('circle'))).toHaveLength(3);
  });

  it('mount：每个点是闭合的钟形路径', () => {
    render(<Chart type="mount" series={series} width={400} />);
    expect(marks()).toHaveLength(3);
    for (const mark of marks()) {
      expect(mark.querySelector('path')!.getAttribute('d')!.endsWith('Z')).toBe(true);
    }
  });
});
});

/**
 * 动画相关的 DOM 契约：延迟只以「比例」出现、柱族同时入场、指示器绕真实
 * 轴心并从零刻度出发。这几条是参考站与移植版最容易悄悄漂开的地方。
 */
describe('Chart 入场与指示器动画', () => {
  const ratioOf = (mark: Element) =>
    Number((mark as HTMLElement).style.getPropertyValue('--chart-entry-delay-ratio'));

  it('柱状图同时入场：写延迟比例 0，不写毫秒延迟', () => {
    render(<Chart type="column" series={series} width={400} />);

    for (const mark of marks()) {
      expect(ratioOf(mark)).toBe(0);
      expect((mark as HTMLElement).style.getPropertyValue('--chart-entry-delay')).toBe('');
    }
  });

  it('漏斗逐项错开：比例从 0 递增到入场时长的 0.3 倍', () => {
    render(
      <Chart
        type="funnel"
        series={[
          {
            name: 's',
            data: [
              { name: 'a', value: 3 },
              { name: 'b', value: 2 },
              { name: 'c', value: 1 },
            ],
          },
        ]}
        width={400}
      />,
    );

    expect(marks().map(ratioOf)).toEqual([0, 0.15, 0.3]);
  });

  it('仪表盘指针绕真实轴心转，并从零刻度入场', () => {
    render(
      <Chart
        type="gauge"
        series={[{ name: '水位', data: [50] }]}
        min={-100}
        max={100}
        width={400}
      />,
    );

    const mark = marks()[0] as HTMLElement;
    // cy = height / 2 + 20 = 170，不是画布垂心中线。
    expect(mark.style.getPropertyValue('--chart-entry-origin')).toBe('200px 170px');
    // min=-100、max=100：零刻度在半圆正中，视觉角 0deg。
    expect(mark.style.getPropertyValue('--chart-entry-start-angle')).toBe('0deg');
    expect(mark.style.getPropertyValue('--chart-entry-arc-start')).not.toBe('');
  });

  it('gaugeNeedleAnimation=false 关闭入场，读数更新时长归零', () => {
    render(
      <Chart
        type="gauge"
        series={[{ name: '水位', data: [50] }]}
        gaugeNeedleAnimation={false}
        width={400}
      />,
    );

    const root = document.querySelector('.animal-chart') as HTMLElement;
    expect(root.style.getPropertyValue('--animal-chart-indicator-duration')).toBe('0ms');
    // 入场关闭：不写时长变量，相位机直接进 done。
    expect(document.querySelector('svg.animal-chart__svg')!.getAttribute('style')).toBeFalsy();
  });

  it('指示器的 duration 同时作为读数更新与未指定 entryDuration 时的入场时长', () => {
    render(
      <Chart
        type="arcbar"
        series={[{ name: '进度', data: [40] }]}
        arcbarAnimation={{ duration: 900 }}
        width={400}
      />,
    );

    const root = document.querySelector('.animal-chart') as HTMLElement;
    expect(root.style.getPropertyValue('--animal-chart-indicator-duration')).toBe('900ms');
    const svg = document.querySelector('svg.animal-chart__svg') as SVGElement;
    expect(svg.style.getPropertyValue('--chart-entry-duration')).toBe('900ms');
  });

  it('entryDuration 优先于指示器的 duration', () => {
    render(
      <Chart
        type="gauge"
        series={[{ name: '水位', data: [50] }]}
        gaugeNeedleAnimation={{ duration: 900 }}
        entryDuration={1200}
        width={400}
      />,
    );

    const svg = document.querySelector('svg.animal-chart__svg') as SVGElement;
    expect(svg.style.getPropertyValue('--chart-entry-duration')).toBe('1200ms');
    const root = document.querySelector('.animal-chart') as HTMLElement;
    // 读数更新仍按指示器配置 900，不被 entryDuration 覆盖。
    expect(root.style.getPropertyValue('--animal-chart-indicator-duration')).toBe('900ms');
  });
});

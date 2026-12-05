/**
 * 极坐标族：扇区（pie / ring / rose）、雷达、弧段（arcbar / gauge）。
 *
 * 与笛卡尔族的区别是命中模型：这里没有「列」，只有角度与半径。
 * 半径一律取绘图区的短边，保证窄容器里也不会画出被裁掉的圆。
 */

import { arc, chartExtent, polar, sector, shortLabel } from './chart-geometry.js';
import type {
  ChartDatumPoint,
  ChartLayout,
  ChartLayoutInput,
  ChartLegendEntry,
  ChartShape,
} from './chart.js';

export interface RadialLayoutInput extends ChartLayoutInput {
  points: ChartDatumPoint[];
  legend: ChartLegendEntry[];
}

/** 扇区族的中心与半径。图例占位在下方，所以纵向多留一点。 */
function radialFrame(width: number, height: number): { cx: number; cy: number; radius: number } {
  return {
    cx: width / 2,
    cy: height / 2,
    radius: Math.max(20, Math.min(width / 2 - 70, height / 2 - 26)),
  };
}

/**
 * 扇区族布局：pie / ring / rose 共用一套角度模型。
 *
 * - `pie`：等半径按比例切角；
 * - `ring`：同样的角度，挖掉内圈，中心显示合计；
 * - `rose`：等角分区，半径按数值的平方根缩放 —— 面积才与数值成正比。
 */
export function sectorLayout(input: RadialLayoutInput): ChartLayout {
  const { options, width, height, points, legend, format } = input;
  const type = options.type ?? 'pie';
  const { cx, cy, radius } = radialFrame(width, height);

  const layout: ChartLayout = {
    width,
    height,
    plot: {
      left: cx - radius,
      right: cx + radius,
      top: cy - radius,
      bottom: cy + radius,
      horizontal: false,
    },
    ticks: [],
    categories: [],
    background: [],
    layers: [],
    marks: [],
    legend,
    polarPlot: { cx, cy, radius, count: points.length },
  };

  // 零值与负值不画：一个 0 值扇区会变成一条看不见的线，还会把角度推进去。
  const data = points.filter((point) => point.value > 0);
  const total = data.reduce((sum, point) => sum + point.value, 0);
  if (total <= 0 || data.length === 0) return layout;

  const inner = type === 'ring' ? radius * 0.66 : 0;
  const max = Math.max(...data.map((point) => point.value));

  let angle = 0;
  for (const point of data) {
    const span =
      type === 'rose'
        ? (Math.PI * 2) / data.length
        : (point.value / total) * Math.PI * 2;
    const start = angle;
    const end = angle + span;
    angle = end;

    const outer = type === 'rose' ? radius * Math.sqrt(point.value / max) : radius;
    // 单项占满整圆时不能画「从圆心出发的扇区」：首尾重合会让路径退化。
    const full = span >= Math.PI * 2 - 1e-9;
    const d =
      full && inner === 0
        ? `M${cx},${cy - radius} A${radius},${radius} 0 1 1 ${cx},${cy + radius} A${radius},${radius} 0 1 1 ${cx},${cy - radius} Z`
        : sector(cx, cy, outer, Math.min(inner, outer * 0.9), start, end);

    const mid = (start + end) / 2;
    const [labelX, labelY] = polar(cx, cy, (inner + outer) / 2, mid);
    const [tagX, tagY] = polar(cx, cy, outer + 15, mid);

    layout.marks.push({
      key: `0-${point.dataIndex}`,
      point,
      x: labelX,
      y: labelY,
      axisPosition: labelX,
      shape: { kind: 'path', d, fill: point.color, stroke: '#fffdf7', strokeWidth: 3 },
      label:
        options.showLabels === true
          ? {
              x: tagX,
              y: tagY + 4,
              text: shortLabel(
                type === 'rose'
                  ? point.name
                  : `${format(point.value)} · ${percentOf(point.value, total)}%`,
                12,
              ),
            }
          : undefined,
    });
  }

  if (type === 'ring') {
    // 中心合计：环形图的内圈是空的，不写点东西会显得像是没画完。
    layout.background.push(
      {
        kind: 'text',
        x: cx,
        y: cy - 6,
        text: shortLabel(format(total), 12),
        fill: '#794f27',
        fontSize: 24,
        fontWeight: 900,
        anchor: 'middle',
        role: 'value-label',
      },
      {
        kind: 'text',
        x: cx,
        y: cy + 16,
        text: '合计',
        fill: '#9f927d',
        fontSize: 12,
        fontWeight: 600,
        anchor: 'middle',
        role: 'axis-label',
      },
    );
  }

  return layout;
}

/**
 * 雷达图。
 *
 * 全系列共用一个值域 —— 每个指标各自归一化会让「A 的 10 分」和「B 的 100 分」
 * 画得一样长，比较就失去了意义。
 */
export function radarLayout(input: RadialLayoutInput): ChartLayout {
  const { options, width, height, points, legend, format } = input;
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.max(20, Math.min(width / 2 - 72, height / 2 - 40));

  const count = Math.max(
    options.categories?.length ?? 0,
    ...options.series.map((series) => series.data.length),
  );

  const layout: ChartLayout = {
    width,
    height,
    plot: { left: cx - radius, right: cx + radius, top: cy - radius, bottom: cy + radius, horizontal: false },
    ticks: [],
    categories: [],
    background: [],
    layers: [],
    marks: [],
    legend,
    polarPlot: { cx, cy, radius, count: Math.max(1, count) },
  };

  // 少于三个维度的雷达退化成线段，读不出「面积」这层含义。
  if (count < 3) return layout;

  const [low, high] = chartExtent(
    points.map((point) => point.value),
    options.min ?? 0,
    options.max,
  );

  const at = (index: number, value: number): [number, number] =>
    polar(
      cx,
      cy,
      radius * Math.max(0, Math.min(1, (value - low) / (high - low))),
      (Math.PI * 2 * index) / count,
    );

  // 四层同心多边形网格
  for (let level = 1; level <= 4; level += 1) {
    const ring = Array.from({ length: count }, (_, index) =>
      polar(cx, cy, (radius * level) / 4, (Math.PI * 2 * index) / count).join(','),
    ).join(' ');
    layout.background.push({
      kind: 'polygon',
      points: ring,
      fill: '#fffdf7',
      fillOpacity: 0.3,
      role: 'grid',
    });
  }

  // 轴线与维度名
  for (let index = 0; index < count; index += 1) {
    const [x, y] = polar(cx, cy, radius, (Math.PI * 2 * index) / count);
    layout.background.push({ kind: 'path', d: `M${cx},${cy} L${x},${y}`, role: 'grid' });

    const [labelX, labelY] = polar(cx, cy, radius + 20, (Math.PI * 2 * index) / count);
    const name =
      options.categories?.[index] ??
      points.find((point) => point.dataIndex === index)?.name ??
      String(index + 1);
    layout.background.push({
      kind: 'text',
      x: labelX,
      y: labelY + 4,
      text: shortLabel(name, 7),
      fill: '#9f927d',
      fontSize: 11,
      fontWeight: 600,
      anchor: 'middle',
      role: 'axis-label',
    });
  }

  const seriesIndexes = [...new Set(points.map((point) => point.seriesIndex))];

  for (const seriesIndex of seriesIndexes) {
    const series = points
      .filter((point) => point.seriesIndex === seriesIndex)
      .sort((a, b) => a.dataIndex - b.dataIndex);

    // 不完整的系列只画点，不画面积：缺一个维度就连错一条边。
    if (series.length === count) {
      layout.layers.push({
        seriesIndex,
        shapes: [
          {
            kind: 'polygon',
            points: series.map((point) => at(point.dataIndex, point.value).join(',')).join(' '),
            fill: series[0].color,
            fillOpacity: 0.16,
            stroke: series[0].color,
            strokeWidth: 2.5,
          },
        ],
      });
    }

    for (const point of series) {
      const [x, y] = at(point.dataIndex, point.value);
      layout.marks.push({
        key: `${seriesIndex}-${point.dataIndex}`,
        point,
        x,
        y,
        axisPosition: x,
        shape: {
          kind: 'circle',
          cx: x,
          cy: y,
          r: 5,
          fill: point.color,
          stroke: '#fffdf7',
          strokeWidth: 2,
        },
        label: options.showLabels
          ? { x, y: y - 10, text: shortLabel(format(point.value)) }
          : undefined,
      });
    }
  }

  return layout;
}

/**
 * 弧段族：arcbar（半圆弧进度）与 gauge（仪表盘）。
 *
 * 两者的读数都取「每个系列的第一项」。区别是 gauge 只用一个系列、带刻度与指针；
 * arcbar 可以把多个系列并排，每条弧有自己的中心读数。
 */
export function gaugeLayout(input: RadialLayoutInput): ChartLayout {
  const { options, width, height, points, legend, format } = input;
  const gauge = options.type === 'gauge';

  const layout: ChartLayout = {
    width,
    height,
    plot: { left: 0, right: width, top: 0, bottom: height, horizontal: false },
    ticks: [],
    categories: [],
    background: [],
    layers: [],
    marks: [],
    legend,
  };

  // 每个系列只取第一项作为当前读数；仪表盘只保留首个系列。
  const firstBySeries = points.filter(
    (point, index) => points.findIndex((item) => item.seriesIndex === point.seriesIndex) === index,
  );
  const data = (gauge ? firstBySeries.slice(0, 1) : firstBySeries).filter(
    (point) => point.value !== undefined,
  );
  if (data.length === 0) return layout;

  const [low, high] = chartExtent([], options.min ?? 0, options.max ?? 100);
  const span = high - low;

  const start = -Math.PI * 0.75;
  const end = Math.PI * 0.75;
  const slot = width / Math.max(1, data.length);

  data.forEach((point, index) => {
    const cx = slot * (index + 0.5);
    const cy = height / 2 + 20;
    const radius = Math.max(20, Math.min(slot / 2 - 22, height / 2 - 38));
    const strokeWidth = gauge ? 18 : 14;

    // 轨道
    layout.background.push({
      kind: 'path',
      d: arc(cx, cy, radius, start, end),
      fill: 'none',
      role: 'track',
      strokeWidth,
    });

    if (gauge) {
      // 八等分刻度与三个刻度值
      for (let tick = 0; tick <= 8; tick += 1) {
        const angle = start + ((end - start) * tick) / 8;
        const [ax, ay] = polar(cx, cy, radius - 20, angle);
        const [bx, by] = polar(cx, cy, radius - 27, angle);
        layout.background.push({
          kind: 'path',
          d: `M${ax},${ay} L${bx},${by}`,
          role: 'axis',
        });
      }

      [low, (low + high) / 2, high].forEach((value, tick) => {
        const [x, y] = polar(cx, cy, radius + 16, start + ((end - start) * tick) / 2);
        layout.background.push({
          kind: 'text',
          x,
          y: y + 4,
          text: shortLabel(format(value), 8),
          fill: '#9f927d',
          fontSize: 11,
          fontWeight: 600,
          anchor: 'middle',
          role: 'axis-label',
        });
      });
    }

    const fraction = span === 0 ? 0 : Math.max(0, Math.min(1, (point.value - low) / span));
    const extra: ChartShape[] = [];

    if (fraction > 0) {
      extra.push({
        kind: 'path',
        d: arc(cx, cy, radius, start, start + fraction * (end - start)),
        fill: 'none',
        stroke: point.color,
        strokeWidth,
      });
    }

    if (gauge) {
      // 指针 + 轴心
      const [needleX, needleY] = polar(cx, cy, radius - 34, start + fraction * (end - start));
      extra.push(
        { kind: 'path', d: `M${cx},${cy} L${needleX},${needleY}`, role: 'needle' },
        { kind: 'circle', cx, cy, r: 7, fill: '#725d42' },
      );
    }

    // 读数与系列名
    extra.push(
      {
        kind: 'text',
        x: cx,
        y: cy + (gauge ? 38 : 0),
        text: shortLabel(format(point.value), 10),
        fill: '#794f27',
        fontSize: 24,
        fontWeight: 900,
        anchor: 'middle',
        role: 'value-label',
      },
      {
        kind: 'text',
        x: cx,
        y: cy + (gauge ? 59 : 26),
        text: shortLabel(point.seriesName, 12),
        fill: '#9f927d',
        fontSize: 12,
        fontWeight: 600,
        anchor: 'middle',
        role: 'axis-label',
      },
    );

    layout.marks.push({
      key: `gauge-${point.seriesIndex}`,
      point,
      x: cx,
      y: cy,
      axisPosition: cx,
      shape: {
        kind: 'circle',
        cx,
        cy,
        r: gauge ? 0 : radius,
        fill: 'none',
        fillOpacity: 0,
      },
      extra,
    });
  });

  return layout;
}

/** 占比（百分数，保留一位小数）。分母为零时返回 0。 */
export function percentOf(value: number, total: number): number {
  if (!Number.isFinite(total) || total <= 0) return 0;
  return Math.round((value / total) * 1000) / 10;
}

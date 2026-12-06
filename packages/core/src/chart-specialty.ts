/**
 * 特殊族：漏斗、词云、地图。
 *
 * 这三者没有共同的坐标模型，各自一套布局：
 *   - funnel 是按阶段宽度收缩的梯形堆叠；
 *   - word 是确定性的螺旋避碰排版（不用随机数，SSR 与客户端才能一致）；
 *   - map 是把调用方给的平面轮廓等比投影。
 */

import { chartExtent, finite, shortLabel } from './chart-geometry.js';
import type {
  ChartDatumPoint,
  ChartLayout,
  ChartLayoutInput,
  ChartLegendEntry,
  ChartShape,
} from './chart.js';

export interface SpecialtyLayoutInput extends ChartLayoutInput {
  points: ChartDatumPoint[];
  legend: ChartLegendEntry[];
}

/**
 * 漏斗图。
 *
 * 保留输入的阶段顺序，宽度按数值比例算 —— 不重排成递减序列，
 * 因为阶段顺序本身就是业务含义（曝光 → 点击 → 下单）。
 */
export function funnelLayout(input: SpecialtyLayoutInput): ChartLayout {
  const { options, width, height, points, legend, format } = input;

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

  const data = points.filter((point) => point.value >= 0);
  const max = Math.max(0, ...data.map((point) => point.value));
  if (data.length === 0 || max <= 0) return layout;

  const step = (height - 40) / Math.max(1, data.length);
  const span = width * 0.7;
  const cx = width / 2;

  data.forEach((point, index) => {
    const upper = (point.value / max) * span;
    // 最后一阶段按自身的 75% 收口：漏斗底端总要有个收口，
    // 否则末段会是一条与上一段等宽的矩形，看不出「漏斗」。
    const next = data[index + 1];
    const lower = point.value === 0 ? 0 : ((next?.value ?? point.value * 0.75) / max) * span;
    const y = 20 + index * step;

    const shape: ChartShape = {
      kind: 'path',
      d:
        `M${cx - upper / 2},${y} H${cx + upper / 2} ` +
        `L${cx + lower / 2},${y + step - 5} H${cx - lower / 2} Z`,
      fill: point.color,
      fillOpacity: 0.55,
      stroke: point.color,
      strokeWidth: 1.5,
    };

    const text: ChartShape = {
      kind: 'text',
      x: cx,
      y: y + step / 2 + 4,
      text: `${shortLabel(point.name, 12)}${
        options.showLabels !== false ? ` · ${format(point.value)}` : ''
      }`,
      fill: '#794f27',
      fontSize: 12,
      fontWeight: 700,
      anchor: 'middle',
      role: 'value-label',
    };

    layout.marks.push({
      key: `funnel-${point.dataIndex}`,
      point,
      x: cx,
      y: y + step / 2,
      axisPosition: y + step / 2,
      shape,
      extra: [text],
    });
  });

  return layout;
}

/**
 * 词云。
 *
 * 排版用阿基米德螺旋逐点试探矩形是否与已放置的词相交。不用随机数：
 * 随机初值会让 SSR 与客户端画出两张不同的词云，视觉基线也就没法比。
 */
export function wordLayout(input: SpecialtyLayoutInput): ChartLayout {
  const { width, height, points, legend } = input;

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

  const data = points.filter((point) => point.value > 0).sort((a, b) => b.value - a.value);
  if (data.length === 0) return layout;

  const boxes: { x: number; y: number; w: number; h: number }[] = [];
  const max = Math.max(1, ...data.map((point) => point.value));

  for (const point of data) {
    const text = shortLabel(point.name, 16);
    // 全角字符按 1 个单位、半角按 0.7 估算宽度：中文与英文混排时
    // 用统一字宽会把中文行撑爆。
    const units = Array.from(text).reduce(
      (sum, char) => sum + ((char.codePointAt(0) ?? 0) > 127 ? 1 : 0.7),
      0,
    );

    let fontSize = Math.min(44, 14 + Math.sqrt(point.value / max) * 30, (width - 30) / Math.max(1, units));
    let box: { x: number; y: number; w: number; h: number } | undefined;

    // 放不下就逐级缩小；缩到 12px 仍放不下时跳过（词仍能在提示与表格里看到）。
    while (fontSize >= 12 && !box) {
      const w = units * fontSize + 12;
      const h = fontSize * 1.5;

      for (let step = 0; step < 1200; step += 1) {
        const angle = step * 0.55;
        const radius = 4.2 * Math.sqrt(step);
        const x = width / 2 + Math.cos(angle) * radius * 2 - w / 2;
        const y = height / 2 + Math.sin(angle) * radius - h / 2;

        if (x < 10 || x + w > width - 10 || y < 10 || y + h > height - 10) continue;
        const overlaps = boxes.some(
          (placed) =>
            x < placed.x + placed.w &&
            x + w > placed.x &&
            y < placed.y + placed.h &&
            y + h > placed.y,
        );
        if (overlaps) continue;

        box = { x, y, w, h };
        break;
      }

      if (!box) fontSize -= 3;
    }

    if (!box) continue;
    boxes.push(box);

    const x = box.x + box.w / 2;
    const y = box.y + box.h / 2;

    layout.marks.push({
      key: `word-${point.dataIndex}`,
      point,
      x,
      y,
      axisPosition: x,
      shape: {
        kind: 'text',
        x,
        y,
        text,
        fill: point.color,
        fontSize,
        fontWeight: 800,
        anchor: 'middle',
        role: 'value-label',
        // 词云在参考站用 `dominantBaseline="central"`。
        baseline: 'central',
      },
    });
  }

  return layout;
}

/**
 * 地图。
 *
 * 只投影调用方给的轮廓，不内置也不请求任何行政区边界 —— 地图数据的授权
 * 与版本是使用方的事。平面坐标约定纵轴向上，与 SVG 相反，所以 y 要取反。
 */
export function mapLayout(input: SpecialtyLayoutInput): ChartLayout {
  const { options, width, height, points, legend } = input;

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

  // 少于三个点的轮廓画不出面；坐标里有非有限数的整条丢掉。
  const regions = (options.regions ?? [])
    .map((region) => ({
      ...region,
      polygons: region.polygons.filter(
        (ring) => ring.length >= 3 && ring.every(([x, y]) => finite(x) && finite(y)),
      ),
    }))
    .filter((region) => region.polygons.length > 0);

  const coordinates = regions.flatMap((region) => region.polygons.flat());
  if (coordinates.length === 0) return layout;

  const [xMin, xMax] = chartExtent(
    coordinates.map((point) => point[0]),
    undefined,
    undefined,
    false,
  );
  const [yMin, yMax] = chartExtent(
    coordinates.map((point) => point[1]),
    undefined,
    undefined,
    false,
  );

  const scale = Math.min((width - 48) / (xMax - xMin), (height - 40) / (yMax - yMin));
  const project = (point: readonly [number, number]): [number, number] => [
    width / 2 + (point[0] - (xMin + xMax) / 2) * scale,
    height / 2 - (point[1] - (yMin + yMax) / 2) * scale,
  ];

  const [low, high] = chartExtent(points.map((point) => point.value));

  regions.forEach((region, index) => {
    const polygons = region.polygons.map((ring) => ring.map(project));
    const d = polygons
      .map(
        (ring) =>
          `${ring.map((point, step) => `${step === 0 ? 'M' : 'L'}${point.join(',')}`).join(' ')} Z`,
      )
      .join(' ');

    const vertices = polygons.flat();
    const x = vertices.reduce((sum, point) => sum + point[0], 0) / vertices.length;
    const y = vertices.reduce((sum, point) => sum + point[1], 0) / vertices.length;

    const point = points.find((item) => item.name === region.name);

    if (!point) {
      // 没有数据的区域仍然画出来，否则地图会缺一块，看起来像绘图失败。
      layout.background.push({
        kind: 'path',
        d,
        fill: '#eae2ce',
        stroke: '#fffdf7',
        strokeWidth: 3,
      });
      return;
    }

    const ratio =
      high === low ? 0 : Math.max(0, Math.min(1, (point.value - low) / (high - low)));

    layout.marks.push({
      key: `region-${index}`,
      point,
      x,
      y,
      axisPosition: x,
      shape: {
        kind: 'path',
        d,
        fill: point.color,
        fillOpacity: 0.3 + ratio * 0.65,
        stroke: '#fffdf7',
        strokeWidth: 3,
      },
      // 区域名默认常驻：参考站的地图统计一直标着地区名，只有显式关掉才隐藏。
      label:
        options.showLabels !== false
          ? {
              x,
              y,
              text: shortLabel(region.name, 8),
            }
          : undefined,
    });
  });

  return layout;
}

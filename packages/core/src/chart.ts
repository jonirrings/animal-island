/**
 * Chart 的布局引擎。
 *
 * 上游把「算坐标」和「画节点」写在一起（React 是 canvas，Vue 是 VNode 拼装），
 * 四框架照搬只会得到四份各自差一点的刻度与柱宽。这里只做前半段：
 * 输入数据与绘图区尺寸，输出**形状描述**（矩形 / 路径 / 圆），四框架负责把描述
 * 渲染成自己的 SVG 节点。副作用是单测可以直接断言数字，不必断言 DOM。
 *
 * 19 种类型全部实现，按三类组织：
 *   - 笛卡尔（column / bar / line / area / mount / mix / scatter / bubble /
 *     candle / time）共用坐标轴框架，在本文件里；
 *   - 极坐标（pie / ring / rose / radar / arcbar / gauge）在 `chart-radial.ts`；
 *   - 特殊（funnel / word / map）在 `chart-specialty.ts`。
 */

import { chartExtent, chartTicks, finite, linePath, shortLabel } from './chart-geometry.js';
import { gaugeLayout, radarLayout, sectorLayout } from './chart-radial.js';
import { funnelLayout, mapLayout, wordLayout } from './chart-specialty.js';

// 几何原语原本住在这个文件里；拆出去后重新导出，公开 API 不变。
export {
  arc,
  chartExtent,
  chartTicks,
  finite,
  linePath,
  polar,
  sector,
  shortLabel,
} from './chart-geometry.js';

// ============================================
// 类型
// ============================================

/** 图表类型。19 种全部实现，名称沿用上游（与 uCharts 一致）。 */
export type ChartType =
  | 'column'
  | 'bar'
  | 'line'
  | 'area'
  | 'mount'
  | 'mix'
  | 'scatter'
  | 'bubble'
  | 'pie'
  | 'ring'
  | 'rose'
  | 'radar'
  | 'arcbar'
  | 'gauge'
  | 'funnel'
  | 'word'
  | 'candle'
  | 'map'
  | 'time';

/** 全部类型清单。 */
export const CHART_ALL_TYPES = [
  'column',
  'bar',
  'line',
  'area',
  'mount',
  'mix',
  'scatter',
  'bubble',
  'pie',
  'ring',
  'rose',
  'radar',
  'arcbar',
  'gauge',
  'funnel',
  'word',
  'candle',
  'map',
  'time',
] as const satisfies readonly ChartType[];

/** 已实现的类型清单（运行时值），19 种全部可用。 */
export const SUPPORTED_CHART_TYPES: readonly ChartType[] = CHART_ALL_TYPES;

/**
 * 尚未实现的类型。
 *
 * 当前为空 —— 19 种全部落地。保留这个导出不为兼容，而因为它与
 * `messages.unsupported` 一起构成「新增类型时不必改组件」的机制：
 * 加一个类型到 `CHART_ALL_TYPES` 但先不进 `SUPPORTED_CHART_TYPES`，
 * 四个框架就会自动给出准确的提示，而不是渲染一张空图。
 */
export const UNSUPPORTED_CHART_TYPES = CHART_ALL_TYPES.filter(
  (candidate) => !(SUPPORTED_CHART_TYPES as readonly string[]).includes(candidate),
);

/** 默认配色：与 Card / Tag 的薄荷、蜜桃、草绿、紫、黄同色系。 */
export const CHART_COLORS = [
  '#19b7a7',
  '#e59266',
  '#8ac68a',
  '#b38ad3',
  '#e4b84f',
  '#7e9fc4',
  '#dc8c9e',
  '#9a835a',
] as const;

/** 以「数据项」为图例的类型；其余类型以「系列」为图例。 */
const ITEM_TYPES = new Set<ChartType>(['pie', 'ring', 'rose', 'funnel', 'word']);

/** 扇区族：共用「按角度切分」的模型。 */
const SECTOR_TYPES = new Set<ChartType>(['pie', 'ring', 'rose']);

/** 数值横轴的类型：按 x 的真实数值排布，不按分类等距。 */
const NUMERIC_X_TYPES = new Set<ChartType>(['scatter', 'bubble', 'time']);

/** 采用横向条形的类型。 */
const HORIZONTAL_TYPES = new Set<ChartType>(['bar']);

/** 一个普通数据点。`x` / `y` / `size` 供散点、气泡与时序图使用。 */
export interface ChartPointInput {
  name?: string;
  value?: number;
  /** 数值横坐标；时序图是用毫秒时间戳 */
  x?: number;
  /** 数值纵坐标；散点 / 气泡 / 时序以它为准 */
  y?: number;
  /** 气泡权重，面积与权重成正比 */
  size?: number;
  /** 单点颜色，优先于系列色 */
  color?: string;
}

/** 一根 K 线。开盘、收盘必须落在最低与最高之间，否则整根丢弃。 */
export interface ChartCandleInput {
  name?: string;
  open: number;
  close: number;
  low: number;
  high: number;
}

/** 地图区域：同一平面坐标系，纵轴向上；一个区域可以有多个闭合轮廓。 */
export interface ChartMapRegionInput {
  name: string;
  polygons: readonly (readonly (readonly [number, number])[])[];
}

/** 一个数据点的写法：数值、缺测、普通点或 K 线。 */
export type ChartDatumInput = number | null | ChartPointInput | ChartCandleInput;

export interface ChartSeriesInput {
  name: string;
  data: readonly ChartDatumInput[];
  color?: string;
  /** 仅 mix 使用：该系列按柱 / 线 / 面积绘制，默认柱 */
  type?: 'column' | 'line' | 'area';
}

/** 布局选项。字段与契约里的 props 一一对应，但不含渲染相关的那部分。 */
export interface ChartOptions {
  type?: ChartType;
  series: readonly ChartSeriesInput[];
  categories?: readonly string[];
  colors?: readonly string[];
  /** 柱 / 条的正负分开堆叠 */
  stacked?: boolean;
  /** 折线 / 面积用平滑曲线 */
  smooth?: boolean;
  /** 画坐标轴与网格 */
  showAxes?: boolean;
  /** 在图形上标数值 */
  showLabels?: boolean;
  min?: number;
  max?: number;
  /** 地图轮廓；仅 map 使用，不内置也不请求任何地理数据 */
  regions?: readonly ChartMapRegionInput[];
}

/** 标准化后的数据点，保留原下标用于缺测占位与回调。 */
export interface ChartDatumPoint {
  type: ChartType;
  seriesIndex: number;
  dataIndex: number;
  seriesName: string;
  name: string;
  value: number;
  color: string;
  /** 数值横坐标；分类图填数据下标 */
  x: number;
  /** 气泡权重；非气泡图恒为 1 */
  size: number;
  /** K 线完整数据；仅 candle 有 */
  candle?: ChartCandleInput;
  /** mix 系列的绘制形态 */
  seriesType?: 'column' | 'line' | 'area';
}

// ============================================
// 形状描述
// ============================================

export type ChartShape =
  | { kind: 'rect'; x: number; y: number; width: number; height: number; rx: number; fill: string }
  | {
      kind: 'path';
      d: string;
      fill?: string;
      fillOpacity?: number;
      stroke?: string;
      strokeWidth?: number;
      /** SVG stroke-dasharray，如网格线的 `'3 6'` */
      dash?: string;
      /**
       * 语义角色。装饰线（网格 / 零线 / 雷达轴 / 仪表轨道）不写颜色，交给样式层：
       * 颜色是主题的事，core 只算几何。
       */
      role?: 'grid' | 'zero' | 'axis' | 'track' | 'needle';
    }
  | {
      kind: 'circle';
      cx: number;
      cy: number;
      r: number;
      fill: string;
      fillOpacity?: number;
      stroke?: string;
      strokeWidth?: number;
    }
  | {
      kind: 'polygon';
      points: string;
      fill?: string;
      fillOpacity?: number;
      stroke?: string;
      strokeWidth?: number;
      /** 装饰用（雷达网格）；数据图形不带 */
      role?: 'grid';
    }
  | {
      kind: 'text';
      x: number;
      y: number;
      text: string;
      fill?: string;
      fontSize?: number;
      fontWeight?: number;
      anchor?: 'start' | 'middle' | 'end';
      /** 语义类名，四框架映射到契约里的 part（如 value-label / axis-label） */
      role?: 'value-label' | 'axis-label';
    };

/** 可聚焦的数据图形 + 提示锚点。 */
export interface ChartMarkLayout {
  key: string;
  point: ChartDatumPoint;
  /** 提示气泡的锚点（图形中心） */
  x: number;
  y: number;
  /** 整列 / 整行的命中位置；分组柱偏移不影响它 */
  axisPosition: number;
  shape: ChartShape;
  /**
   * 同一数据点的附加图形。用于「一个点由多个基本形状组成」的场景：
   * K 线是影线 + 实体，仪表盘是弧段 + 指针 + 读数，漏斗是梯形 + 阶段名。
   * 它们共享同一个交互身份与提示锚点，不该拆成多个 mark。
   */
  extra?: ChartShape[];
  /** 图形上的数值标签 */
  label?: { x: number; y: number; text: string };
}

export interface ChartTick {
  value: number;
  /** 网格线两端 */
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** 刻度文字位置与对齐 */
  textX: number;
  textY: number;
  anchor: 'start' | 'middle' | 'end';
  text: string;
}

export interface ChartCategoryLabel {
  x: number;
  y: number;
  anchor: 'start' | 'middle' | 'end';
  text: string;
}

export interface ChartPlot {
  left: number;
  right: number;
  top: number;
  bottom: number;
  horizontal: boolean;
}

export interface ChartLegendEntry {
  key: string;
  name: string;
  color: string;
}

export interface ChartLayout {
  width: number;
  height: number;
  plot: ChartPlot;
  /** 数值轴网格与刻度 */
  ticks: ChartTick[];
  /** 分类轴标签 */
  categories: ChartCategoryLabel[];
  /** 零基线；只有跨零时才给 */
  zeroLine?: { x1: number; y1: number; x2: number; y2: number };
  /** 折线 / 面积的整条路径，用于图例联动时的整体淡化 */
  layers: { seriesIndex: number; shapes: ChartShape[] }[];
  /** 装饰层：网格、刻度、中心文字、雷达环。不参与交互，也不随图例淡化 */
  background: ChartShape[];
  /** 逐个数据点 / 扇区 */
  marks: ChartMarkLayout[];
  legend: ChartLegendEntry[];
  /**
   * 极坐标命中区。雷达按维度角度命中，弧段按半径判断内外。
   * 组件层通常不读它（靠图形自身事件），`hitTestChart` 需要。
   */
  polarPlot?: { cx: number; cy: number; radius: number; count: number };
}

/** 布局输入。`hidden` 用于图例点击后隐藏对应系列或数据项。 */
export interface ChartLayoutInput {
  options: ChartOptions;
  width: number;
  height: number;
  format: (value: number) => string;
  hidden?: readonly string[];
}

// ============================================
// 数据标准化
// ============================================

/**
 * 把输入标准化成绘图点。
 *
 * 无效点直接丢弃（不补零）：null 表示缺测，NaN 表示调用方算错了。
 * 两者都不该被静默画成 0，否则「这根柱子是 0 还是没数据」就分不清了。
 */
export function normalizeChartData(options: ChartOptions): ChartDatumPoint[] {
  const type = options.type ?? 'column';
  const palette = options.colors?.length ? options.colors : CHART_COLORS;
  const categories = options.categories ?? [];
  const points: ChartDatumPoint[] = [];

  options.series.forEach((series, seriesIndex) => {
    series.data.forEach((datum, dataIndex) => {
      if (datum === null) return;

      const object: ChartPointInput | undefined =
        typeof datum === 'object' && !('open' in datum) ? (datum as ChartPointInput) : undefined;
      const candle =
        typeof datum === 'object' && 'open' in datum ? (datum as ChartCandleInput) : undefined;

      // K 线必须有自洽的 OHLC：最低不能高于开盘/收盘，最高不能低于它们。
      // 不自洽的 K 线画出来是「上下影线穿过实体」，比不画更容易误读。
      if (type === 'candle') {
        if (!candle) return;
        const ohlc = [candle.open, candle.close, candle.low, candle.high];
        if (!ohlc.every(finite)) return;
        if (candle.low > Math.min(candle.open, candle.close)) return;
        if (candle.high < Math.max(candle.open, candle.close)) return;
      }

      const numericX = NUMERIC_X_TYPES.has(type);

      // 散点 / 气泡 / 时序必须有真实的 x 与 y：没有横坐标的散点只能落在 0 上，
      // 那会与「x 真的是 0」混在一起。
      if (numericX && (!finite(object?.x) || !finite(object?.y))) return;

      const value = typeof datum === 'number'
        ? datum
        : candle
          ? candle.close
          : numericX
            ? (object?.y as number)
            : object?.value;

      if (!finite(value)) return;
      // 扇区族不接受负值：负扇区没有几何意义。
      if (SECTOR_TYPES.has(type) && value < 0) return;

      // 气泡的权重必须是正数：0 或负数算不出面积。
      let size = 1;
      if (type === 'bubble' && object?.size !== undefined) {
        if (!finite(object.size) || object.size <= 0) return;
        size = object.size;
      }

      points.push({
        type,
        seriesIndex,
        dataIndex,
        seriesName: series.name,
        name: object?.name ?? candle?.name ?? categories[dataIndex] ?? String(dataIndex + 1),
        value,
        color:
          object?.color ??
          series.color ??
          palette[(ITEM_TYPES.has(type) ? dataIndex : seriesIndex) % palette.length],
        x: numericX ? (object?.x as number) : dataIndex,
        size,
        candle,
        seriesType: series.type,
      });
    });
  });

  // 单项图例的类型只取第一个系列：多系列的扇区 / 漏斗 / 词云没有可读的叠加方式。
  return ITEM_TYPES.has(type) ? points.filter((point) => point.seriesIndex === 0) : points;
}

// ============================================
// 布局
// ============================================

/** 图例项：单项类型按数据项，其余按系列。 */
export function chartLegend(
  options: ChartOptions,
  points: readonly ChartDatumPoint[],
): ChartLegendEntry[] {
  const type = options.type ?? 'column';

  if (ITEM_TYPES.has(type)) {
    return points.map((point) => ({
      key: `item:${point.dataIndex}`,
      name: point.name,
      color: point.color,
    }));
  }

  const palette = options.colors?.length ? options.colors : CHART_COLORS;

  return options.series.map((series, seriesIndex) => ({
    key: `series:${seriesIndex}`,
    name: series.name,
    color: series.color ?? palette[seriesIndex % palette.length],
  }));
}

/**
 * 图例项的 key → 要隐藏的下标。
 *
 * `series:N` 隐藏整个系列，`item:N` 隐藏单个数据项（饼图）。两种 key 混在一个集合里
 * 会分不清 `series:1` 与 `item:1`，所以分成两个 Set 返回。
 */
export function hiddenIndexes(hidden: readonly string[]): {
  series: Set<number>;
  items: Set<number>;
} {
  const series = new Set<number>();
  const items = new Set<number>();

  for (const key of hidden) {
    const [kind, index] = key.split(':');
    if (index === undefined) continue;
    if (kind === 'series') series.add(Number(index));
    else if (kind === 'item') items.add(Number(index));
  }

  return { series, items };
}

/** 只要系列下标时的便捷函数（绝大多数调用点只关心系列）。 */
export function hiddenSeriesIndexes(hidden: readonly string[]): Set<number> {
  return hiddenIndexes(hidden).series;
}

/**
 * 计算整张图的布局。
 *
 * 绘图区边距取上游的值（左 62 / 上 28 / 下 44）：左侧留出四位数的刻度，
 * 底部留出分类标签。横向条形图把左 62 加宽到 90 —— 分类名横着排。
 */
export function computeChartLayout(input: ChartLayoutInput): ChartLayout {
  const { options } = input;
  const type = options.type ?? 'column';
  const hidden = hiddenIndexes(input.hidden ?? []);

  // 图例必须从未过滤的数据建：过滤后再建，被隐藏的那一项会从图例里消失，
  // 用户就再也点不回来了。
  const normalizedPoints = normalizeChartData(options);
  const allPoints = normalizedPoints.filter(
    (point) => !hidden.series.has(point.seriesIndex) && !hidden.items.has(point.dataIndex),
  );

  const legend = chartLegend(options, normalizedPoints);
  const radial = { ...input, points: allPoints, legend };

  // 各族分派。笛卡尔族（含默认）留在下面，因为它们共用坐标轴框架。
  if (SECTOR_TYPES.has(type)) return sectorLayout(radial);
  if (type === 'radar') return radarLayout(radial);
  if (type === 'arcbar' || type === 'gauge') return gaugeLayout(radial);
  if (type === 'funnel') return funnelLayout(radial);
  if (type === 'word') return wordLayout(radial);
  if (type === 'map') return mapLayout(radial);

  return cartesianLayout({ ...input, points: allPoints, legend });
}

/**
 * 笛卡尔族布局：column / bar / line / area / mount / mix / scatter / bubble /
 * candle / time。
 *
 * 十种类型共用同一套坐标轴、刻度与提示命中，差异只在「每个数据点画成什么」。
 * 把差异收在 `drawMark` 里，轴的部分只写一次。
 */
function cartesianLayout(
  input: ChartLayoutInput & { points: ChartDatumPoint[]; legend: ChartLegendEntry[] },
): ChartLayout {
  const { options, width, height, format, points: allPoints, legend } = input;
  const type = options.type ?? 'column';

  const horizontal = HORIZONTAL_TYPES.has(type);
  const numericX = NUMERIC_X_TYPES.has(type);

  const left = horizontal ? 90 : 62;
  const right = width - 24;
  const top = 28;
  const bottom = height - 44;
  const plotWidth = right - left;
  const plotHeight = bottom - top;

  const seriesIndexes = [...new Set(allPoints.map((point) => point.seriesIndex))];
  const categoryCount = Math.max(
    options.categories?.length ?? 0,
    ...options.series.map((series) => series.data.length),
    1,
  );

  const stackedBars = Boolean(options.stacked) && (type === 'column' || type === 'bar');

  // mix：每个系列自己决定画柱还是画线；不堆叠（线与柱混在一起堆叠没有意义）。
  const isMix = type === 'mix';
  const columnSeries = isMix
    ? seriesIndexes.filter(
        (index) => (options.series[index]?.type ?? 'column') === 'column',
      )
    : seriesIndexes;

  const sums = new Map<number, [number, number]>();
  for (const point of allPoints) {
    const sum = sums.get(point.dataIndex) ?? [0, 0];
    sum[point.value < 0 ? 0 : 1] += point.value;
    sums.set(point.dataIndex, sum);
  }

  // 数值轴范围：柱状堆叠看分类合计，K 线看整根影线，其余看数值本身。
  const values = stackedBars
    ? [...sums.values()].flat()
    : allPoints.flatMap((point) =>
        point.candle ? [point.candle.low, point.candle.high] : [point.value],
      );

  const ticks = chartTicks(values, options.min, options.max);
  const low = ticks[0];
  const high = ticks[ticks.length - 1];

  const clamp = (value: number): number => Math.max(0, Math.min(1, (value - low) / (high - low)));
  const yAt = (value: number): number => bottom - clamp(value) * plotHeight;
  const barX = (value: number): number => left + clamp(value) * plotWidth;
  const base = yAt(0);

  // 数值横轴：按真实 x 排布；分类轴：按槽位排布（缺测也占位）。
  const [xLow, xHigh] = numericX
    ? chartExtent(
        allPoints.map((point) => point.x),
        undefined,
        undefined,
        false,
      )
    : [0, 1];
  const xAt = (point: ChartDatumPoint): number =>
    numericX
      ? left + ((point.x - xLow) / (xHigh - xLow || 1)) * plotWidth
      : left + ((point.dataIndex + 0.5) / categoryCount) * plotWidth;

  const layout: ChartLayout = {
    width,
    height,
    plot: { left, right, top, bottom, horizontal },
    ticks: [],
    categories: [],
    background: [],
    layers: [],
    marks: [],
    legend,
  };

  if (options.showAxes !== false) {
    ticks.forEach((value) => {
      const x = left + clamp(value) * plotWidth;
      const y = yAt(value);
      layout.ticks.push({
        value,
        x1: horizontal ? x : left,
        x2: horizontal ? x : right,
        y1: horizontal ? top : y,
        y2: horizontal ? bottom : y,
        textX: horizontal ? x : left - 10,
        textY: horizontal ? bottom + 23 : y + 4,
        anchor: horizontal ? 'middle' : 'end',
        text: shortLabel(format(value), 10),
      });
    });

    layout.background.push(
      ...layout.ticks.map(
        (tick): ChartShape => ({
          kind: 'path',
          d: `M${tick.x1},${tick.y1} L${tick.x2},${tick.y2}`,
          role: 'grid',
          dash: '3 6',
        }),
      ),
    );

    if (low < 0 && high > 0) {
      layout.zeroLine = {
        x1: horizontal ? barX(0) : left,
        x2: horizontal ? barX(0) : right,
        y1: horizontal ? top : base,
        y2: horizontal ? bottom : base,
      };
      layout.background.push({
        kind: 'path',
        d: `M${layout.zeroLine.x1},${layout.zeroLine.y1} L${layout.zeroLine.x2},${layout.zeroLine.y2}`,
        role: 'zero',
      });
    }

    if (numericX) {
      // 数值横轴的刻度与数值轴不同：这里显示 x 的值（时序图显示 HH:mm）。
      for (let index = 0; index <= 4; index += 1) {
        const value = xLow + ((xHigh - xLow) * index) / 4;
        const text = shortLabel(format(value), 10);
        layout.categories.push({
          x: left + (plotWidth * index) / 4,
          y: bottom + 24,
          anchor: 'middle',
          text,
        });
      }
    } else {
      // 标签太密时隔几个画一个：每个标签至少占 70px（横轴）或 30px（纵轴）。
      const step = Math.max(
        1,
        Math.ceil(
          categoryCount /
            Math.max(
              2,
              Math.floor((horizontal ? plotHeight : plotWidth) / (horizontal ? 30 : 70)),
            ),
        ),
      );

      for (let index = 0; index < categoryCount; index += step) {
        const label =
          options.categories?.[index] ??
          allPoints.find((point) => point.dataIndex === index)?.name ??
          String(index + 1);
        layout.categories.push(
          horizontal
            ? {
                x: left - 12,
                y: top + ((index + 0.5) * plotHeight) / categoryCount + 4,
                anchor: 'end',
                text: shortLabel(label, 7),
              }
            : {
                x: left + ((index + 0.5) * plotWidth) / categoryCount,
                y: bottom + 24,
                anchor: 'middle',
                text: shortLabel(label, 8),
              },
        );
      }
    }
  }

  const smooth = options.smooth === true;

  /** 该系列画成线还是柱。mix 看系列自己的 type，其余看图表类型。 */
  const modeOf = (seriesIndex: number): string => {
    if (isMix) return options.series[seriesIndex]?.type ?? 'column';
    return type;
  };

  // 折线族与 mix 的线系列先连成整条路径。
  for (const seriesIndex of seriesIndexes) {
    const mode = modeOf(seriesIndex);
    if (mode !== 'line' && mode !== 'area' && mode !== 'time') continue;

    const series = allPoints
      .filter((point) => point.seriesIndex === seriesIndex)
      .sort((a, b) => a.dataIndex - b.dataIndex);

    // 缺测处断开：下标不连续就起一个新段，不能跨过去连线。
    // 数值横轴没有「下标连续」的概念，缺测直接由数据点是否相邻体现。
    const segments: ChartDatumPoint[][] = [];
    for (const point of series) {
      const current = segments[segments.length - 1];
      const previous = current?.[current.length - 1];
      if (!current || !previous || (!numericX && point.dataIndex !== previous.dataIndex + 1)) {
        segments.push([point]);
      } else {
        current.push(point);
      }
    }

    const shapes: ChartShape[] = [];
    segments.forEach((segment) => {
      const coords = segment.map((point): [number, number] => [xAt(point), yAt(point.value)]);
      const path = linePath(coords, smooth);

      if (mode === 'area') {
        const first = coords[0];
        const last = coords[coords.length - 1];
        shapes.push({
          kind: 'path',
          d: `${path} L${last[0]},${base} L${first[0]},${base} Z`,
          fill: segment[0].color,
          fillOpacity: 0.18,
        });
      }

      shapes.push({
        kind: 'path',
        d: path,
        fill: 'none',
        stroke: segment[0].color,
        strokeWidth: 3,
      });
    });

    if (shapes.length > 0) layout.layers.push({ seriesIndex, shapes });
  }

  // 逐点：柱 / 条 / 山 / 点 / 气泡 / K 线
  const accumulated = new Map<number, [number, number]>();
  const groupCount = stackedBars ? 1 : Math.max(1, columnSeries.length);
  const bubbleMax = Math.max(
    Number.MIN_VALUE,
    ...allPoints.filter((point) => point.type === 'bubble').map((point) => point.size),
  );

  for (const seriesIndex of seriesIndexes) {
    const mode = modeOf(seriesIndex);
    const series = allPoints
      .filter((point) => point.seriesIndex === seriesIndex)
      .sort((a, b) => a.dataIndex - b.dataIndex);
    const groupIndex = stackedBars ? 0 : Math.max(0, columnSeries.indexOf(seriesIndex));

    for (const point of series) {
      const x = xAt(point);
      const y = yAt(point.value);
      let anchorX = x;
      let anchorY = y;
      let shape: ChartShape;
      let extra: ChartShape[] | undefined;

      if (mode === 'column' || mode === 'bar' || type === 'column' || type === 'bar') {
        const slot = (horizontal ? plotHeight : plotWidth) / categoryCount;
        const breadth = Math.max(1, Math.min(42, (slot * 0.7) / groupCount));

        const sum = accumulated.get(point.dataIndex) ?? [0, 0];
        const side = point.value < 0 ? 0 : 1;
        const startValue = stackedBars ? sum[side] : 0;
        const endValue = startValue + point.value;
        sum[side] = endValue;
        accumulated.set(point.dataIndex, sum);

        const offset = (groupIndex - (groupCount - 1) / 2) * breadth;

        if (horizontal) {
          anchorX = barX(endValue);
          anchorY = top + (point.dataIndex + 0.5) * slot + offset;
          shape = {
            kind: 'rect',
            x: Math.min(barX(startValue), anchorX),
            y: anchorY - breadth * 0.43,
            width: Math.abs(anchorX - barX(startValue)),
            height: breadth * 0.86,
            rx: stackedBars ? 2 : Math.min(9, breadth / 2),
            fill: point.color,
          };
        } else {
          anchorX = x + offset;
          anchorY = yAt(endValue);
          shape = {
            kind: 'rect',
            x: anchorX - breadth * 0.43,
            y: Math.min(yAt(startValue), anchorY),
            width: breadth * 0.86,
            height: Math.abs(yAt(startValue) - anchorY),
            rx: stackedBars ? 2 : Math.min(9, breadth / 2),
            fill: point.color,
          };
        }
      } else if (mode === 'mount') {
        // 山峰：每个点一个钟形（或圆润峰顶），峰顶仍精确落在数值高度。
        const half = (plotWidth / categoryCount) * 0.43;
        const outline = smooth
          ? `M${x - half},${base} C${x - half * 0.5},${base} ${x - half * 0.5},${y} ${x},${y}` +
            ` C${x + half * 0.5},${y} ${x + half * 0.5},${base} ${x + half},${base} Z`
          : `M${x - half},${base} Q${x - half * 0.4},${base} ${x},${y}` +
            ` Q${x + half * 0.4},${base} ${x + half},${base} Z`;
        shape = {
          kind: 'path',
          d: outline,
          fill: point.color,
          fillOpacity: 0.75,
          stroke: point.color,
          strokeWidth: 2,
        };
      } else if (mode === 'candle' && point.candle) {
        const candle = point.candle;
        const breadth = Math.max(
          2,
          Math.min(24, (plotWidth / categoryCount / Math.max(1, seriesIndexes.length)) * 0.6),
        );
        anchorX += (seriesIndexes.indexOf(seriesIndex) - (seriesIndexes.length - 1) / 2) * breadth;

        // 涨绿跌红：与上游一致（A 股习惯是红涨，这里沿用上游的绿涨）。
        const color = candle.close >= candle.open ? '#dc7367' : '#3b9d85';

        shape = {
          kind: 'path',
          d: `M${anchorX},${yAt(candle.high)} L${anchorX},${yAt(candle.low)}`,
          stroke: color,
          strokeWidth: 2,
        };
        extra = [
          {
            kind: 'rect',
            x: anchorX - breadth / 2,
            y: Math.min(yAt(candle.open), yAt(candle.close)),
            width: breadth,
            height: Math.max(2, Math.abs(yAt(candle.open) - yAt(candle.close))),
            rx: 2,
            fill: color,
          },
        ];
        anchorY = yAt(candle.close);
      } else if (mode === 'scatter' || mode === 'bubble') {
        const radius =
          mode === 'bubble' ? Math.sqrt(point.size / bubbleMax) * 22 : 6;
        shape = {
          kind: 'circle',
          cx: x,
          cy: y,
          r: radius,
          fill: point.color,
          fillOpacity: mode === 'bubble' ? 0.55 : 1,
          stroke: mode === 'bubble' ? point.color : '#fffdf7',
          strokeWidth: 2,
        };
      } else {
        // 折线 / 面积的数据点用圆点标出，半径 4 与上游一致。
        shape = {
          kind: 'circle',
          cx: x,
          cy: y,
          r: 4,
          fill: point.color,
          stroke: '#fffdf7',
          strokeWidth: 2,
        };
      }

      layout.marks.push({
        key: `${seriesIndex}-${point.dataIndex}`,
        point,
        x: anchorX,
        y: anchorY,
        axisPosition: horizontal
          ? top + ((point.dataIndex + 0.5) * plotHeight) / categoryCount
          : x,
        shape,
        extra,
        label:
          options.showLabels === true
            ? {
                x: anchorX,
                y: anchorY - 12,
                text: shortLabel(format(point.value)),
              }
            : undefined,
      });
    }
  }

  return layout;
}

export { percentOf } from './chart-radial.js';

/**
 * 命中测试：坐标落在哪个图形上。
 *
 * 分类图按列 / 行命中（分组柱之间的空隙也算），饼图按角度命中。
 * 落在绘图区外返回 undefined —— 提示不该在图表外面冒出来。
 */
export function hitTestChart(
  layout: ChartLayout,
  x: number,
  y: number,
  type: ChartType,
): ChartMarkLayout | undefined {
  const { plot } = layout;

  if (type === 'pie') {
    const dx = x - (plot.left + plot.right) / 2;
    const dy = y - (plot.top + plot.bottom) / 2;
    const radius = (plot.right - plot.left) / 2;
    if (Math.hypot(dx, dy) > radius) return undefined;

    // 十二点方向为 0，顺时针为正；换算成与扇区一致的角度。
    let angle = Math.atan2(dx, -dy);
    if (angle < 0) angle += Math.PI * 2;

    let cursor = 0;
    for (const mark of layout.marks) {
      const total = layout.marks.reduce((sum, item) => sum + Math.max(0, item.point.value), 0);
      const span = total > 0 ? (Math.max(0, mark.point.value) / total) * Math.PI * 2 : 0;
      if (angle >= cursor && angle < cursor + span) return mark;
      cursor += span;
    }
    return undefined;
  }

  if (x < plot.left || x > plot.right || y < plot.top || y > plot.bottom) return undefined;

  const axis = plot.horizontal ? y : x;
  let nearest: ChartMarkLayout | undefined;
  let distance = Infinity;

  for (const mark of layout.marks) {
    const value = Math.abs(axis - mark.axisPosition);
    if (value < distance) {
      nearest = mark;
      distance = value;
    }
  }

  return nearest;
}

/**
 * 同一分类 / 同一横坐标下的一组图形。
 *
 * 用于 axis 提示：悬停一根柱子时，把同分类的其他系列一起列出来。
 */
export function relatedMarks(
  marks: readonly ChartMarkLayout[],
  active: ChartMarkLayout,
): ChartMarkLayout[] {
  if (active.point.type === 'pie') return [active];
  return marks.filter((mark) => mark.point.dataIndex === active.point.dataIndex);
}

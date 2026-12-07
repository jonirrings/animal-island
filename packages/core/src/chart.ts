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

import { applyChartEntry, type ChartEntry, type ChartLayoutEntry } from './chart-entry.js';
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
/** MA5 均线的颜色（与参考站一致，深金褐，在绿红 K 线之间可辨）。 */
const CANDLE_MA_COLOR = '#97703e';

/**
 * 成交量刻度的紧凑写法：`1.2万` / `3.4亿`。
 *
 * 成交量动辄五六位数，原样写会把纵轴撑宽、把绘图区挤小。
 */
function formatVolume(value: number): string {
  if (!finite(value)) return '';
  if (Math.abs(value) >= 1e8) return `${trimZero(value / 1e8)}亿`;
  if (Math.abs(value) >= 1e4) return `${trimZero(value / 1e4)}万`;
  return String(Math.round(value));
}

/** 保留一位小数并去掉 `.0`：`1.0万` 读起来不如 `1万`。 */
function trimZero(value: number): string {
  return (Math.round(value * 10) / 10).toString();
}

/** K 线可选的三种工具。 */
export type ChartCandleFeature = 'volume' | 'movingAverage' | 'drawing';

/** 全部工具，顺序即工具栏顺序。 */
export const CANDLE_FEATURES: readonly ChartCandleFeature[] = [
  'volume',
  'movingAverage',
  'drawing',
];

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
/** 时间戳的本地「时:分」，时序图横轴与提示的缺省格式。 */
export function hourMinute(value: number): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const pad = (part: number): string => String(part).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}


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
  /** 成交量；只有开启「成交量」工具时用到 */
  volume?: number;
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
  /**
   * K 线的工具集合：成交量副图、MA5 均线、手绘趋势线。
   * 只在 `type: 'candle'` 下生效，默认空数组（纯 K 线）。
   */
  candleFeatures?: readonly ChartCandleFeature[];
  /**
   * 数值横轴（时序图）的 x 格式化。
   *
   * 与 `format`（数值轴）分开：时序图的横轴是时间戳，用数值格式化会输出
   * `1759660800000`。缺省时时序图显示本地 `HH:mm`，散点 / 气泡显示数值。
   */
  xFormat?: (value: number) => string;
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
  /**
   * 连续 5 期收盘均价；仅 K 线有。
   *
   * 缺测会打断窗口：不足 5 期或中间有缺测时不给值，绘制时按断点拆成多段，
   * 而不是把缺口连成直线（那会让「数据缺失」看起来像「价格平稳」）。
   */
  candleAverage?: number;
  /** mix 系列的绘制形态 */
  seriesType?: 'column' | 'line' | 'area';
}

// ============================================
// 形状描述
// ============================================

export type ChartShape =
  | {
      kind: 'rect';
      x: number;
      y: number;
      width: number;
      height: number;
      rx: number;
      fill: string;
      fillOpacity?: number;
    }
  | {
      kind: 'path';
      d: string;
      fill?: string;
      fillOpacity?: number;
      stroke?: string;
      strokeWidth?: number;
      /** SVG stroke-dasharray，如网格线的 `'3 6'`；进度弧用 `'1 2'` 配 pathLength=1 */
      dash?: string;
      /**
       * SVG stroke-dashoffset。进度弧用它表达「显示多少」：`1 - 比例`。
       *
       * 为什么不用几何：`d` 属性无法被 CSS 过渡，把比例画进 path 会让入场与
       * 读数更新都变成瞬变。参考站就是固定画整条轨道、只动 dashoffset。
       */
      dashOffset?: number;
      /**
       * 元素整体隐藏（进度弧比例为 0 时）。`dashoffset=1` 已经看不见弧身，
       * 但 `stroke-linecap: round` 仍会留一个圆点，所以另外置 hidden。
       */
      hidden?: boolean;
      /**
       * 绕 (originX, originY) 旋转的角度（度，顺时针为正）。
       *
       * 仪表盘指针用它：几何固定成「从中心指向右侧」，角度只走 CSS transform。
       * 把角度画进 `d` 会让读数更新无法过渡（`d` 不能被 CSS 动画），
       * 指针只能瞬跳 —— 参考站就是靠 `--gauge-needle-angle` + transition。
       */
      rotate?: number;
      originX?: number;
      originY?: number;
      /**
       * 语义角色。装饰线（网格 / 零线 / 雷达轴 / 仪表轨道）不写颜色，交给样式层：
       * 颜色是主题的事，core 只算几何。
       */
      role?: 'grid' | 'zero' | 'axis' | 'track' | 'needle' | 'progress';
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
      /**
       * 语义类名。`value-label` 是数据点旁的数值标签（入场时淡入）；
       * `center-value` 是环形合计 / 圆弧读数（入场全程可见，不参与淡入）。
       */
      role?: 'value-label' | 'axis-label' | 'center-value';
      /**
       * 垂直对齐方式。**默认不设**（SVG 默认 baseline），与参考站一致。
       *
       * 只有三处需要 `central`：环形图中心的两行合计、词云文字 —— 参考站
       * 就是在这些元素上写 `dominantBaseline="central"`，其余文字一律用默认
       * baseline。四个框架统一给所有文字加 central 会让整体下移约 3.5px，
       * 仪表盘刻度因此贴到轨道上。不能按 role 推断：gauge 的中心读数与环形
       * 合计同为 `center-value`，但一个用 baseline、一个用 central。
       */
      baseline?: 'central';
    };

/**
 * 按系列整组绘制的图层：折线 / 面积的路径、雷达的面积轮廓。
 *
 * 多数图层不参与入场（折线靠整组擦出，本身不动）；雷达例外 —— 参考站的
 * `.radar` 类同时挂在面积 polygon 与数据点 circle 上，两者一起从中心放大。
 */
export interface ChartLayer {
  seriesIndex: number;
  shapes: ChartShape[];
  /** 整组入场；缺省表示这一层不随入场缩放 */
  entry?: ChartEntry;
}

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
  /**
   * 图形上的数值标签。
   *
   * `anchor` 缺省时渲染成 `middle`（柱状图、折线等图内标签）。饼图 / 玫瑰图
   * 的外圈标签按左右分侧：左侧 `end`、右侧 `start`，这样文字都朝外延伸，
   * 不会压回扇区。参考站就是这么做的。
   */
  label?: { x: number; y: number; text: string; anchor?: 'start' | 'middle' | 'end' };
  /**
   * 入场几何提示：只有「怎么动取决于数据量程或轴心」的图形需要。
   *
   * 仪表盘的指针绕真实轴心 (cx, cy) 转、且从零刻度而不是量程起点出发；
   * 这些都不是入场策略能自己推出来的，必须由布局告知。
   */
  entryHint?: { startAngle?: number; originX?: number; originY?: number; arcStart?: number };
  /**
   * 入场方式与逐项延迟。由 `applyChartEntry` 统一标上，四个组件只负责把值
   * 写到 `data-entry` 与两个自定义属性上，不各自决定「柱状图该怎么长」。
   */
  entry?: ChartEntry;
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
  /**
   * 价格区的下边界（用户坐标）。
   *
   * 开启成交量副图后价格区被压缩，`plot.bottom` 仍是整块绘图区的底边（十字
   * 准线、命中测试要用），而价格到 y 的映射要用这个值。手绘线也必须用它，
   * 否则在副图上画出来的线会落到价格区之外。
   */
  priceBottom?: number;
  /** 数值轴网格与刻度 */
  ticks: ChartTick[];
  /** 分类轴标签 */
  categories: ChartCategoryLabel[];
  /** 零基线；只有跨零时才给 */
  zeroLine?: { x1: number; y1: number; x2: number; y2: number };
  /** 折线 / 面积的整条路径，用于图例联动时的整体淡化 */
  layers: ChartLayer[];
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
  /**
   * 整个绘图区的入场编排（擦出 / 扫过 / 指示器）。与每个图形的入场是两件事，
   * 可以同时存在。由 `applyChartEntry` 统一标上。
   */
  entry?: ChartLayoutEntry;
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
 * 数据明细的一行。
 *
 * 面板要展示的是「原始数据长什么样」，不是「图上画成什么样」：因此它基于
 * `normalizeChartData` 的全量点（含被图例隐藏的），而不是布局里的 `marks`。
 */
export interface ChartDataRow {
  /** 稳定的行标识，形如 `0-2`（系列下标-数据下标） */
  key: string;
  series: string;
  name: string;
  /** 已格式化的数值描述；K 线与数值横轴类型是多段拼接 */
  value: string;
}

/**
 * 把数据点整理成表格行。
 *
 * 放在 core 而不是在各组件里拼：同一个点的描述必须四个框架一致。K 线的
 * 「开 / 收 / 低 / 高」、散点的「x · y」、气泡的权重后缀，任何一份写错都会让
 * 同一张图在不同框架里给出不同的明细。
 *
 * 时序图的 x 按 **UTC** 格式化而不是本地时区：本站示例是 SSR 的，构建机与
 * 浏览器时区不同时，本地格式化会让服务端与客户端生成两份不同的文本 —— 那正是
 * 上一轮踩过的 hydration mismatch。`toISOString` 与运行环境无关。
 */
export function chartDataRows(
  points: readonly ChartDatumPoint[],
  type: ChartType,
  format: (value: number) => string,
): ChartDataRow[] {
  return points.map((point) => ({
    key: `${point.seriesIndex}-${point.dataIndex}`,
    series: point.seriesName,
    name: point.name,
    value: describeDatum(point, type, format),
  }));
}

/** 一个数据点的可读描述。 */
function describeDatum(
  point: ChartDatumPoint,
  type: ChartType,
  format: (value: number) => string,
): string {
  if (point.candle) {
    const { open, close, low, high } = point.candle;
    return `开 ${format(open)} / 收 ${format(close)} / 低 ${format(low)} / 高 ${format(high)}`;
  }

  if (type === 'scatter' || type === 'bubble' || type === 'time') {
    const x = type === 'time' ? formatTimestamp(point.x) : format(point.x);
    const base = `${x} · ${format(point.value)}`;
    return type === 'bubble' ? `${base} · 权重 ${format(point.size)}` : base;
  }

  return format(point.value);
}

/** UTC 时间戳；越界时回退到原值，不让一个坏数据点抛异常。 */
function formatTimestamp(value: number): string {
  if (!Number.isFinite(value)) return String(value);
  try {
    return new Date(value).toISOString().replace('T', ' ').slice(0, 19);
  } catch {
    return String(value);
  }
}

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

  // K 线的 MA5：按系列各算各的，窗口内不足 5 期或中间有缺测时不给值。
  if (type === 'candle') {
    const MA_PERIOD = 5;
    for (let index = 0; index < points.length; index += 1) {
      const first = points[index - MA_PERIOD + 1];
      const point = points[index];
      if (!first || !point || first.seriesIndex !== point.seriesIndex) continue;
      // 同一系列在下标上连续才成窗口：跨系列或中间缺测都不算。
      if (point.dataIndex - first.dataIndex !== MA_PERIOD - 1) continue;
      let sum = 0;
      for (let offset = index - MA_PERIOD + 1; offset <= index; offset += 1) {
        sum += points[offset]!.value / MA_PERIOD;
      }
      point.candleAverage = sum;
    }
  }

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

  return applyChartEntry(familyLayout(type, radial, input, allPoints, legend), type);
}

/** 按族分派。笛卡尔族（含默认）留在下面，因为它们共用坐标轴框架。 */
function familyLayout(
  type: ChartType,
  radial: ChartLayoutInput & { points: ChartDatumPoint[]; legend: ChartLegendEntry[] },
  input: ChartLayoutInput,
  allPoints: ChartDatumPoint[],
  legend: ChartLegendEntry[],
): ChartLayout {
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

  // ---- K 线工具：成交量副图会把价格区压缩到底部 ----
  const candleFeatures =
    type === 'candle' ? (options.candleFeatures ?? []) : ([] as readonly ChartCandleFeature[]);
  const volumeOn = candleFeatures.includes('volume');
  // 副图高度取价格区的 27%，夹在 46–96px：太小读不出量、太大抢走价格空间。
  const volumeHeight = volumeOn
    ? Math.max(46, Math.min(96, Math.round((bottom - top) * 0.27)))
    : 0;
  /** 价格区的下边界。没有副图时就是整个绘图区底边。 */
  const priceBottom = bottom - volumeHeight;
  const plotWidth = right - left;
  /** 价格区的纵向跨度。所有价格到 y 的映射都用它，而不是整块绘图区。 */
  const plotHeight = priceBottom - top;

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
  const yAt = (value: number): number => priceBottom - clamp(value) * plotHeight;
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
    priceBottom: priceBottom === bottom ? undefined : priceBottom,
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
        y2: horizontal ? priceBottom : y,
        textX: horizontal ? x : left - 10,
        textY: horizontal ? priceBottom + 23 : y + 4,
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
        y2: horizontal ? priceBottom : base,
      };
      layout.background.push({
        kind: 'path',
        d: `M${layout.zeroLine.x1},${layout.zeroLine.y1} L${layout.zeroLine.x2},${layout.zeroLine.y2}`,
        role: 'zero',
      });
    }

    if (numericX) {
      // 数值横轴的刻度与数值轴不同：这里显示 x 的值（时序图默认 HH:mm）。
      // 用 `xFormat` 而不是 `format`：后端返回的时间戳按数值格式化会变成
      // `1759660800000` 这种没法读的刻度。
      const xLabel =
        options.xFormat ??
        (type === 'time' ? (value: number) => hourMinute(value) : format);
      for (let index = 0; index <= 4; index += 1) {
        const value = xLow + ((xHigh - xLow) * index) / 4;
        const text = shortLabel(xLabel(value), 10);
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

      /**
       * 柱 / 条 / 山峰的入场原点：参考站是 `transform-origin: 0 ${base}px`
       * （柱、山峰）与 `${barX(0)}px 0`（条），也就是从基线 / 零刻度线缩放，
       * 而不是绕画布中心向两头张开。这两个值只有布局知道。
       */
      const entryHint =
        mode === 'mount'
          ? { originX: 0, originY: base }
          : mode === 'column' || type === 'column' || mode === 'bar' || type === 'bar'
            ? horizontal
              ? { originX: barX(0), originY: 0 }
              : { originX: 0, originY: base }
            : undefined;

      layout.marks.push({
        key: `${seriesIndex}-${point.dataIndex}`,
        point,
        x: anchorX,
        y: anchorY,
        axisPosition: horizontal
          ? top + ((point.dataIndex + 0.5) * plotHeight) / categoryCount
          : x,
        entryHint,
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

  // ---- K 线工具：成交量副图与 MA5 ----
  // 两者都作为「整组图层」渲染在图形之下：它们不参与命中，也不该抢焦点。
  if (type === 'candle') {
    if (volumeOn) {
      const volumeTop = priceBottom + 22;
      const volumeBottom = bottom;
      const volumes = allPoints
        .map((point) => point.candle?.volume)
        .filter((value): value is number => finite(value) && value > 0);
      const volumeMax = volumes.length ? Math.max(...volumes) : 0;

      // 副图标题与量刻度：没有成交量时明说「暂无成交量」，比留一片空白清楚。
      layout.background.push({
        kind: 'text',
        x: left,
        y: volumeTop - 6,
        text: volumeMax > 0 ? '成交量' : '暂无成交量',
        fill: '#9f927d',
        fontSize: 11,
        fontWeight: 600,
        anchor: 'start',
        role: 'axis-label',
      });
      if (volumeMax > 0) {
        layout.background.push({
          kind: 'text',
          x: left - 10,
          y: volumeTop + 4,
          text: formatVolume(volumeMax),
          fill: '#9f927d',
          fontSize: 10,
          fontWeight: 600,
          anchor: 'end',
          role: 'axis-label',
        });
        layout.background.push({
          kind: 'text',
          x: left - 10,
          y: volumeBottom + 4,
          text: '0',
          fill: '#9f927d',
          fontSize: 10,
          fontWeight: 600,
          anchor: 'end',
          role: 'axis-label',
        });
      }

      const breadth = Math.max(2, Math.min(24, (plotWidth / categoryCount) * 0.6));
      const bars: ChartShape[] = [];
      for (const point of allPoints) {
        const volume = point.candle?.volume;
        if (!finite(volume)) continue;
        const x = xAt(point) - breadth / 2;
        const height = volumeMax > 0 ? (volume / volumeMax) * (volumeBottom - volumeTop) : 0;
        bars.push({
          kind: 'rect',
          x,
          y: volumeBottom - height,
          width: breadth,
          // 零量也给 1px 的可见细线：完全消失会让人以为那一根没有成交数据。
          height: Math.max(volume > 0 ? 1 : 0.5, height),
          rx: 0,
          fill: point.color,
          fillOpacity: 0.7,
        });
      }
      layout.layers.push({ seriesIndex: -1, shapes: bars });
    }

    if (candleFeatures.includes('movingAverage')) {
      // 均线按系列各画一条；窗口断开处分成多段，不跨缺口连线。
      const seriesIndexesAll = [...new Set(allPoints.map((point) => point.seriesIndex))];
      for (const seriesIndex of seriesIndexesAll) {
        const series = allPoints.filter((point) => point.seriesIndex === seriesIndex);
        const runs: [number, number][][] = [];
        let previousIndex = Number.NEGATIVE_INFINITY;
        for (const point of series) {
          if (point.candleAverage === undefined) continue;
          if (point.dataIndex !== previousIndex + 1) runs.push([]);
          runs[runs.length - 1]!.push([xAt(point), yAt(point.candleAverage)]);
          previousIndex = point.dataIndex;
        }
        const shapes: ChartShape[] = runs.map((run) =>
          run.length === 1
            ? { kind: 'circle', cx: run[0]![0], cy: run[0]![1], r: 2.5, fill: CANDLE_MA_COLOR }
            : { kind: 'path', d: linePath(run), fill: 'none', stroke: CANDLE_MA_COLOR, strokeWidth: 2 },
        );
        if (shapes.length) layout.layers.push({ seriesIndex, shapes });
      }
    }
  }

  return layout;
}

/**
 * 提示里每个数据点的「占比 / 转化率」。
 *
 * 抽到 core 的理由：四个框架必须给出同样的百分比，否则同一份数据在不同框架
 * 里的提示内容会不一样。
 *
 * - `percentage`：扇区族与漏斗都算，但**分母不同** —— 扇区用「可见合计」
 *   （隐藏图例后分母随之变化），漏斗用**首阶段**（漏斗的起点才是 100%）。
 * - `conversion`：漏斗里相对上一可见阶段的转化率。上一阶段为 0 时不给
 *   （除零没有意义，也不该显示 0%）。
 *
 * 返回与 `related` 等长、同序的数组。
 */
export function tooltipExtras(
  type: ChartType,
  marks: readonly ChartMarkLayout[],
  related: readonly ChartMarkLayout[],
): { percentage?: number; conversion?: number }[] {
  const showsShare = SECTOR_TYPES.has(type) || type === 'funnel';
  if (!showsShare) return related.map(() => ({}));

  const total = marks.reduce((sum, mark) => sum + Math.max(0, mark.point.value), 0);
  const denominator = type === 'funnel' ? (marks[0]?.point.value ?? 0) : total;

  return related.map((mark) => {
    const index = marks.indexOf(mark);
    const previous = index > 0 ? (marks[index - 1]?.point.value ?? 0) : 0;
    return {
      percentage: denominator > 0 ? (mark.point.value / denominator) * 100 : undefined,
      conversion:
        type === 'funnel' && index > 0 && previous > 0
          ? (mark.point.value / previous) * 100
          : undefined,
    };
  });
}

/** 趋势线端点：锚在「第几根 K 线 + 什么价格」上，而不是像素。 */
export interface ChartCandleAnchor {
  index: number;
  label: string;
  price: number;
}

/**
 * 价格坐标 <-> 屏幕坐标的投影，四个框架共用。
 *
 * 端点存「下标 + 价格」而不是像素：重新测量宽度、窗口缩放、数据右移之后线
 * 仍然钉在同一根 K 线的同一价位上。价格区用 `priceBottom`（开了成交量副图时
 * 它比 `plot.bottom` 高），否则线会画进副图里。
 */
export function candleProjection(layout: ChartLayout, labels: readonly string[]) {
  const priceTop = layout.plot.top;
  const priceBottom = layout.priceBottom ?? layout.plot.bottom;
  const low = layout.ticks[0]?.value ?? 0;
  const high = layout.ticks[layout.ticks.length - 1]?.value ?? 0;
  const count = labels.length;

  const project = (anchor: ChartCandleAnchor): { x: number; y: number } | undefined => {
    if (count === 0) return undefined;
    let index = anchor.index;
    // 数据前移（新增一根、移除最旧一根）后按下标钉住的点会漂；按标签重定位。
    // 找不到或标签重复时返回 undefined（这一条不画），而不是画到错位置。
    if (labels[index] !== anchor.label) {
      index = labels.indexOf(anchor.label);
      if (index < 0 || labels.lastIndexOf(anchor.label) !== index) return undefined;
    }
    const { left, right } = layout.plot;
    return {
      x: left + ((index + 0.5) / count) * (right - left),
      y: priceBottom - ((anchor.price - low) / (high - low || 1)) * (priceBottom - priceTop),
    };
  };

  /** 屏幕坐标 → 端点。`rect` 是绘图面（划线矩形）的包围盒。 */
  const anchorAt = (
    clientX: number,
    clientY: number,
    rect: { left: number; top: number; width: number; height: number },
  ): ChartCandleAnchor => {
    const index = Math.max(
      0,
      Math.min(count - 1, Math.floor(((clientX - rect.left) / rect.width) * count)),
    );
    const ratio = rect.height ? (clientY - rect.top) / rect.height : 0;
    return {
      index,
      label: labels[index] ?? String(index + 1),
      price: Math.max(low, Math.min(high, low + (high - low) * (1 - ratio))),
    };
  };

  return { project, anchorAt, low, high, count };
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

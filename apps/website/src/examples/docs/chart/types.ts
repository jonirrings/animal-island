/**
 * Chart 示例的公共类型 —— 与参考站 demo 的 `gallery-shared.ts` 对应。
 *
 * 这份目录逐项复刻参考站的示例内容：19 种类型、每种 4 组样式示例，标题、
 * 说明、数据、配色与内联样式都与原版一致，便于两边并排比对。
 *
 * 不 import 任何框架包：四个框架的示例实现共用这里的数据，从其中一个包引
 * 类型会让另外三份在类型层面依赖它。
 */

/** 图表类型名，与核心包 `ChartType` 的取值一致。 */
export const CHART_TYPE_NAMES = [
  'column',
  'bar',
  'line',
  'area',
  'mount',
  'mix',
  'pie',
  'ring',
  'rose',
  'radar',
  'scatter',
  'bubble',
  'arcbar',
  'gauge',
  'funnel',
  'word',
  'candle',
  'time',
  'map',
] as const;

export type ChartTypeName = (typeof CHART_TYPE_NAMES)[number];

/** 普通数据点。字段与核心包 `ChartPointInput` 同形。 */
export interface ChartPoint {
  name?: string;
  value?: number;
  /** 数值横坐标；时序图是毫秒时间戳 */
  x?: number;
  /** 数值纵坐标；散点 / 气泡 / 时序以它为准 */
  y?: number;
  /** 气泡权重 */
  size?: number;
  /** 单点颜色，优先于系列色 */
  color?: string;
}

/** 一根 K 线。可选 `volume` 供成交量副图使用。 */
export interface ChartCandle {
  name?: string;
  open: number;
  close: number;
  low: number;
  high: number;
  volume?: number;
}

export type ChartDatum = number | null | ChartPoint | ChartCandle;

export interface ChartSeries {
  name: string;
  data: ChartDatum[];
  color?: string;
  /** 仅 mix 使用 */
  type?: 'column' | 'line' | 'area';
}

/** 地图区域；纵轴向上，一个区域可以多个闭合轮廓。 */
export interface ChartMapRegion {
  name: string;
  polygons: [number, number][][];
}

/** 内联样式。四框架的 `style` prop 都接受这份形状。 */
export type ChartStyle = Record<string, string | number>;

/**
 * 一组示例的完整配置。
 *
 * 字段与参考站 `ChartGalleryExample.props` 一一对应，只保留本站 Chart 支持的
 * 部分：原版的 `candleFeatures`、`defaultCandleFeatures`、`xFormatter`、
 * `tooltip.showPercentage` 尚未移植，示例里也没有用到其它未支持的项。
 * 动画相关的三项已随 Chart 一起移植。
 */
export interface ChartExampleProps {
  type: ChartTypeName;
  series: ChartSeries[];
  categories?: string[];
  title: string;
  description: string;
  height?: number;
  colors?: string[];
  legend?: boolean;
  stacked?: boolean;
  smooth?: boolean;
  showAxes?: boolean;
  showLabels?: boolean;
  min?: number;
  max?: number;
  valueFormatter?: (value: number) => string;
  regions?: ChartMapRegion[];
  style?: ChartStyle;
  /** 入场时长（毫秒）；`default` 时不写，用组件默认值 */
  entryDuration?: number;
  /** gauge 指针动画；false 关闭，对象里的 duration 同时是读数更新时长 */
  gaugeNeedleAnimation?: boolean | { duration?: number };
  /** arcbar 进度弧动画；false 关闭，对象里的 duration 同时是读数更新时长 */
  arcbarAnimation?: boolean | { duration?: number };
}

/** 独立样式示例：配置同时用于绘制与「查看配置」。 */
export interface ChartGalleryExample {
  /** 在同一类型内保持稳定 */
  id: string;
  props: ChartExampleProps;
}

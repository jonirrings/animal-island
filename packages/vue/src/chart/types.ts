import type { ChartDatumInput, ChartMapRegionInput, ChartType } from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import type { CSSProperties, VNodeChild } from 'vue';

export type {
  ChartCandleInput,
  ChartDatumInput,
  ChartLayout,
  ChartMapRegionInput,
  ChartMarkLayout,
  ChartPointInput,
  ChartSeriesInput,
  ChartType,
} from '@animal-island/core';

/**
 * 支持的类型清单直接来自 core：19 种全部落地。
 *
 * 这里不再维护第二份清单 —— 组件用 `SUPPORTED_CHART_TYPES.includes(type)` 判断，
 * 在 core 里加一个类型就四框架同时可用，不会出现「core 画得出、框架说没移植」。
 */
export { SUPPORTED_CHART_TYPES, UNSUPPORTED_CHART_TYPES } from '@animal-island/core';

/** 数据系列；与 core 的输入同形，只是把只读数组放宽成普通数组。 */
export interface ChartSeries {
  name: string;
  /** 数值 / 缺测 / 普通点 / K 线；K 线只在 candle 类型下有意义 */
  data: ChartDatumInput[];
  color?: string;
  /** 仅 mix 使用：该系列按柱 / 线 / 面积绘制，默认柱 */
  type?: 'column' | 'line' | 'area';
}

export interface ChartTooltipOptions {
  /** axis 聚合同分类的系列；item 只显示当前图形 */
  trigger?: 'axis' | 'item';
  /** 显示十字准线 */
  crosshair?: boolean;
}

export interface ChartDatumEvent {
  type: ChartType;
  seriesIndex: number;
  dataIndex: number;
  seriesName: string;
  name: string;
  value: number;
}

export interface ChartProps {
  /** 图表类型 */
  type?: ChartType;
  /** 数据系列 */
  series: ChartSeries[];
  /** 分类标签 */
  categories?: string[];
  /** 标题 */
  title?: VNodeChild;
  /** 辅助说明 */
  description?: VNodeChild;
  /** 绘图区高度，最小 180 */
  height?: number;
  /** 绘图区宽度；缺省实测容器，仅在无布局环境传入 */
  width?: number;
  /** 配色组 */
  colors?: string[];
  /** 显示可点击图例 */
  legend?: boolean;
  /** 数据提示开关或配置 */
  tooltip?: boolean | ChartTooltipOptions;
  /** 高亮当前图形并淡化其他 */
  highlight?: boolean;
  /** 点击 / Enter 锁定读数，Escape 解除 */
  selectable?: boolean;
  /** 正负分开的堆叠 */
  stacked?: boolean;
  /** 平滑曲线 */
  smooth?: boolean;
  /** 显示坐标轴与网格 */
  showAxes?: boolean;
  /** 在图形上标数值 */
  showLabels?: boolean;
  /** 数值轴下限 */
  min?: number;
  /** 数值轴上限 */
  max?: number;
  /** 地图轮廓，仅 map 使用；组件不内置也不请求任何地理数据 */
  regions?: readonly ChartMapRegionInput[];
  /** 刻度、提示与标签共用的格式化 */
  valueFormatter?: (value: number) => string;
  /** 加载状态 */
  loading?: boolean;
  /** 空态内容 */
  emptyText?: VNodeChild;
  /** 文案覆盖 */
  messages?: DeepPartial<Messages['chart']>;
  /** 无可见标题时的无障碍名 */
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
  /**
   * 点击数据图形时触发。
   * Vue 里回调按 props 传函数（与 emit 相比调用方拿得到原始事件对象）。
   */
  onDatumClick?: (datum: ChartDatumEvent) => void;
}

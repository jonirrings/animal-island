/**
 * 图表类型目录 —— 逐字复刻参考站 `demo/chartPages.ts`。
 *
 * 侧栏「图表统计」分组与页面里的类型切换条共用这份清单：名称、英文名与一句
 * 说明都取自参考站，顺序也一致。
 */

import type { ChartTypeName } from './types';

export interface ChartPageInfo {
  /** 类型名，也是深链后缀 */
  type: ChartTypeName;
  /** 中文名称 */
  label: string;
  /** 切换条 title 里的英文名 */
  englishLabel: string;
  /** 图表用途 */
  desc: string;
}

export const CHART_PAGES: readonly ChartPageInfo[] = [
  { type: 'column', label: '柱状图', englishLabel: 'Column', desc: '分类数值对比，支持分组与正负值堆叠。' },
  { type: 'bar', label: '条状图', englishLabel: 'Bar', desc: '横向比较与排名，长分类名称更容易阅读。' },
  { type: 'line', label: '折线图', englishLabel: 'Line', desc: '连续趋势与多系列比较，支持曲线和缺测断点。' },
  { type: 'area', label: '面积图', englishLabel: 'Area', desc: '用柔和填充表达趋势与体量。' },
  { type: 'mount', label: '山峰图', englishLabel: 'Mountain', desc: '海岛山丘形状的分类数值展示。' },
  { type: 'mix', label: '混合图', englishLabel: 'Mixed', desc: '柱状、折线和面积组合，共用同一数值轴。' },
  { type: 'pie', label: '饼图', englishLabel: 'Pie', desc: '用扇区面积表达各项占比。' },
  { type: 'ring', label: '环形图', englishLabel: 'Ring', desc: '环形占比与中心合计。' },
  { type: 'rose', label: '玫瑰图', englishLabel: 'Rose', desc: '等角度扇区，通过面积表达数值。' },
  { type: 'radar', label: '雷达图', englishLabel: 'Radar', desc: '多个维度的共同量纲对比，缺测不自动补零。' },
  { type: 'scatter', label: '散点图', englishLabel: 'Scatter', desc: '观察两个数值维度的分布与关系。' },
  { type: 'bubble', label: '气泡图', englishLabel: 'Bubble', desc: '气泡面积表达第三个数值维度。' },
  { type: 'arcbar', label: '圆弧进度', englishLabel: 'ArcBar', desc: '多项指标的目标完成进度。' },
  { type: 'gauge', label: '仪表盘', englishLabel: 'Gauge', desc: '单个数值的刻度、指针与当前读数。' },
  { type: 'funnel', label: '漏斗图', englishLabel: 'Funnel', desc: '按业务顺序展示阶段转化，不自动重排数据。' },
  { type: 'word', label: '词云图', englishLabel: 'WordCloud', desc: '按权重排列词条，支持数据查看与点击。' },
  {
    type: 'candle',
    label: 'K线图',
    englishLabel: 'Candlestick',
    desc: '查看开收盘与高低价，可叠加 5 期均线、成交量副图和手绘趋势线。',
  },
  { type: 'time', label: '时序图', englishLabel: 'TimeSeries', desc: '按真实时间间隔排列的数据趋势。' },
  { type: 'map', label: '地图统计', englishLabel: 'Map', desc: '使用调用方提供的区域轮廓展示空间统计。' },
];

/** 按类型取一项。找不到就抛错，而不是渲染一张空图。 */
export function pageOf(type: ChartTypeName): ChartPageInfo {
  const found = CHART_PAGES.find((item) => item.type === type);
  if (!found) throw new Error(`[chart] ${type} 不在类型目录里`);
  return found;
}

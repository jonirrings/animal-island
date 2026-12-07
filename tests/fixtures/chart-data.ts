/**
 * Chart 契约夹具的共享数据。
 *
 * 19 种类型的输入形状不同（数值、OHLC、坐标点、轮廓），四个框架的夹具必须用
 * 同一份数据 —— 否则「某个框架的 map 画不出来」会被误判成实现问题，其实是
 * 夹具喂错了数据。这里定义一次，四份 main 只负责把它传给组件。
 */

export interface ChartPoint {
  name?: string;
  value?: number;
  x?: number;
  y?: number;
  size?: number;
}

export interface ChartCandle {
  name: string;
  open: number;
  close: number;
  low: number;
  high: number;
}

export interface ChartSeries {
  name: string;
  data: (number | null | ChartPoint | ChartCandle)[];
  type?: 'column' | 'line' | 'area';
}

export interface ChartRegion {
  name: string;
  polygons: [number, number][][];
}

const single: ChartSeries[] = [{ name: '访问量', data: [10, 20, 30] }];
const multi: ChartSeries[] = [
  { name: '访问量', data: [10, 20, 30] },
  { name: '下单量', data: [5, 15, 25] },
];
const sectors: ChartSeries[] = [
  {
    name: '占比',
    data: [
      { name: '苹果', value: 1 },
      { name: '梨', value: 2 },
      { name: '桃', value: 1 },
    ],
  },
];
const radar: ChartSeries[] = [
  { name: '甲', data: [8, 6, 4, 7] },
  { name: '乙', data: [5, 9, 7, 3] },
];
// 六根 K 线 + 成交量：少于五根算不出 MA5，没有 volume 则成交量副图永远是
// 「暂无成交量」—— 两项 K 线工具都测不到。数据本身仍是虚构的演示值。
const candles: ChartSeries[] = [
  {
    name: '股价',
    data: [
      { name: '周一', open: 10, close: 14, low: 8, high: 16, volume: 12000 },
      { name: '周二', open: 14, close: 11, low: 9, high: 15, volume: 8000 },
      { name: '周三', open: 11, close: 16, low: 10, high: 18, volume: 21000 },
      { name: '周四', open: 16, close: 13, low: 12, high: 17, volume: 15000 },
      { name: '周五', open: 13, close: 15, low: 11, high: 16, volume: 9000 },
      { name: '周六', open: 15, close: 17, low: 14, high: 19, volume: 26000 },
    ],
  },
];
const scatter: ChartSeries[] = [
  {
    name: '样本',
    data: [
      { x: 0, y: 1, name: 'a' },
      { x: 1, y: 2, name: 'b' },
      { x: 9, y: 3, name: 'c' },
    ],
  },
];
const bubble: ChartSeries[] = [
  {
    name: '样本',
    data: [
      { x: 1, y: 1, size: 1 },
      { x: 2, y: 2, size: 4 },
      { x: 3, y: 3, size: 9 },
    ],
  },
];
const time: ChartSeries[] = [
  {
    name: '负载',
    data: [
      { x: 0, y: 10 },
      { x: 60_000, y: 30 },
      { x: 180_000, y: 20 },
    ],
  },
];
const funnel: ChartSeries[] = [
  {
    name: '转化',
    data: [
      { name: '曝光', value: 100 },
      { name: '点击', value: 60 },
      { name: '下单', value: 20 },
    ],
  },
];
const word: ChartSeries[] = [
  {
    name: '词频',
    data: [
      { name: '岛屿', value: 100 },
      { name: '动物', value: 60 },
      { name: '森林', value: 30 },
      { name: '海风', value: 10 },
    ],
  },
];
const gauge: ChartSeries[] = [{ name: '完成率', data: [75] }];
const arcbar: ChartSeries[] = [
  { name: '完成率', data: [75] },
  { name: '准时率', data: [40] },
];
const mix: ChartSeries[] = [
  { name: '销量', type: 'column', data: [10, 20, 30] },
  { name: '趋势', type: 'line', data: [12, 18, 28] },
];
const map: ChartSeries[] = [
  {
    name: '人口',
    data: [
      { name: '北岛', value: 10 },
      { name: '南岛', value: 100 },
    ],
  },
];

const regions: ChartRegion[] = [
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
];

/** 每种类型的输入形状不同，夹具按 type 自动切换。 */
export function chartSeriesFor(type: string, preset: string | null): ChartSeries[] {
  switch (type) {
    case 'pie':
    case 'ring':
    case 'rose':
      return sectors;
    case 'radar':
      return radar;
    case 'candle':
      return candles;
    case 'scatter':
      return scatter;
    case 'bubble':
      return bubble;
    case 'time':
      return time;
    case 'funnel':
      return funnel;
    case 'word':
      return word;
    case 'gauge':
      return gauge;
    case 'arcbar':
      return arcbar;
    case 'mix':
      return mix;
    case 'map':
      return map;
    default:
      return preset === 'multi' ? multi : single;
  }
}

/** 分类轴：雷达用四个维度名，其余用月份。 */
export function chartCategoriesFor(type: string): string[] {
  if (type === 'radar') return ['速度', '力量', '耐力', '技巧'];
  // K 线的横轴是交易日：用月份会让轴标签（一月…）与数据点名称（周一…）
  // 对不上，画线时按名称重定位也会错位。
  if (type === 'candle') return ['周一', '周二', '周三', '周四', '周五', '周六'];
  return ['一月', '二月', '三月'];
}

/** 只有 map 需要轮廓；其余传空数组。 */
export function chartRegionsFor(type: string): ChartRegion[] | undefined {
  return type === 'map' ? regions : undefined;
}

/** 弧段族的固定范围；其余类型让引擎自动算。 */
export function chartRangeFor(type: string): { min?: number; max?: number } {
  return type === 'gauge' || type === 'arcbar' ? { min: 0, max: 100 } : {};
}

/** 未知类型专门用一个不存在的名字，验证「尚未移植」的空态。 */
export const UNKNOWN_TYPE = 'unknown';

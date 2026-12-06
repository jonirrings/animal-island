/**
 * 每类型的基础示例配置 —— 逐字复刻参考站 `demo/components/Chart/data.ts`。
 *
 * 「基础示例与状态切换」与「交互细节体验」两段都用它：同一份配置驱动主图与
 * 交互图，切换数据时只换数值，不换结构。
 */

import type { ChartExampleProps, ChartMapRegion, ChartTypeName } from './types';

/** 示例均为虚构岛屿统计。 */
const categories = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const trend = [32, 46, 38, 62, 55, 79, 68];
const comparison = [24, 31, 42, 48, 39, 61, 54];
const proportions = [
  { name: '果园', value: 38 },
  { name: '海岸', value: 27 },
  { name: '露营地', value: 21 },
  { name: '花田', value: 14 },
];

/** 虚构岛屿分区轮廓，平面坐标，不代表真实行政区边界。 */
export const regions: ChartMapRegion[] = [
  {
    name: '果园',
    polygons: [
      [
        [0, 2],
        [1, 5],
        [4, 6],
        [5, 3],
        [3, 2],
      ],
    ],
  },
  {
    name: '海岸',
    polygons: [
      [
        [5, 3],
        [4, 6],
        [7, 5],
        [9, 3],
        [8, 1],
      ],
    ],
  },
  {
    name: '露营地',
    polygons: [
      [
        [0, 2],
        [3, 2],
        [5, 3],
        [5, 0],
        [2, -1],
      ],
    ],
  },
  {
    name: '花田',
    polygons: [
      [
        [5, 3],
        [8, 1],
        [7, -1],
        [5, 0],
      ],
    ],
  },
];

/** 基础示例配置，不含 title / description（由调用方补）。 */
export type ExampleProps = Omit<ChartExampleProps, 'title' | 'description'>;

/** 根据类型构造独立示例，所有数据结构都可直接复制用于公开 API。 */
export function exampleProps(type: ChartTypeName, alternate = false): ExampleProps {
  const values = alternate ? [51, 35, 72, 49, 86, 60, 93] : trend;

  // 特殊图形使用其必需的坐标或区间数据，不用随机数伪造稳定性。
  if (['pie', 'ring', 'rose', 'funnel', 'map'].includes(type)) {
    return {
      type,
      series: [
        {
          name: '到访人数',
          data: proportions.map((p, i) => ({
            ...p,
            value: alternate ? p.value + i * 7 + 5 : p.value,
          })),
        },
      ],
      regions: type === 'map' ? regions : undefined,
      showLabels: type === 'map',
    };
  }

  if (type === 'radar') {
    return {
      type,
      categories: ['生态', '服务', '交通', '设施', '景观'],
      max: 100,
      series: [
        { name: '本月', data: alternate ? [86, 70, 90, 60, 85] : [72, 90, 65, 82, 94] },
        { name: '上月', data: [60, 74, 78, 65, 81] },
      ],
    };
  }

  if (type === 'scatter' || type === 'bubble') {
    return {
      type,
      series: [
        {
          name: '海岸活动',
          data: [
            { name: '拾贝', x: 12, y: alternate ? 42 : 28, size: 12 },
            { name: '钓鱼', x: 30, y: 55, size: 25 },
            { name: '潜水', x: 46, y: 38, size: 18 },
            { name: '观景', x: 65, y: 72, size: 38 },
          ],
        },
        {
          name: '林间活动',
          data: [
            { name: '采果', x: 20, y: 42, size: 20 },
            { name: '野餐', x: 42, y: 64, size: 32 },
            { name: '露营', x: 58, y: 48, size: 16 },
          ],
        },
      ],
    };
  }

  if (type === 'gauge' || type === 'arcbar') {
    return {
      type,
      min: 0,
      max: 100,
      valueFormatter: (value) => `${Math.round(value)}%`,
      series:
        type === 'gauge'
          ? [{ name: '岛屿舒适度', data: [alternate ? 91 : 72] }]
          : [
              { name: '植树目标', data: [alternate ? 88 : 72] },
              { name: '步道维护', data: [alternate ? 76 : 58] },
            ],
    };
  }

  if (type === 'word') {
    return {
      type,
      series: [
        {
          name: '提及次数',
          data: [
            '海风',
            '露营',
            '星空',
            '果园',
            '钓鱼',
            '日落',
            '咖啡',
            '贝壳',
            '花田',
            '步道',
            '朋友',
            '野餐',
          ].map((name, i) => ({ name, value: (alternate ? 15 - i : 12 - i) * 8 })),
        },
      ],
    };
  }

  if (type === 'candle') {
    return {
      type,
      categories: ['10/01', '10/02', '10/03', '10/04', '10/05', '10/06'],
      min: 20,
      series: [
        {
          name: '集市价格（示例）',
          data: [
            { open: 40, close: 55, low: 32, high: 62, volume: 1400 },
            { open: 55, close: 48, low: 44, high: 66, volume: 980 },
            { open: 48, close: alternate ? 70 : 62, low: 42, high: 74, volume: alternate ? 2100 : 1650 },
            { open: 62, close: 68, low: 54, high: 78, volume: 1870 },
            { open: 68, close: 51, low: 47, high: 72, volume: 2240 },
            { open: 51, close: 64, low: 45, high: 70, volume: 1520 },
          ],
        },
      ],
    };
  }

  if (type === 'time') {
    return {
      type,
      series: [
        {
          name: '实时到访',
          data: [0, 5, 15, 20, 45, 60].map((minutes, i) => ({
            name: `${minutes} 分钟`,
            x: Date.UTC(2026, 9, 31, 2, minutes),
            y: values[i]!,
          })),
        },
      ],
    };
  }

  return {
    type,
    categories,
    series: [
      { name: '本周', data: values, type: 'column' },
      { name: '上周', data: comparison, type: type === 'mix' ? 'line' : undefined },
    ],
  };
}

/** 边界示例：负值、零值与缺测。只有四个分类轴类型展示。 */
export const EDGE_CASE = {
  title: '盈余与支出',
  categories: ['周一', '周二', '周三', '周四', '周五'],
  series: [{ name: '净变化', data: [18, -12, null, 0, 26] }],
} as const;

/** 在单类型页展示边界示例的类型。 */
export const EDGE_TYPES: readonly ChartTypeName[] = ['column', 'bar', 'line', 'area'];

/**
 * 山峰对照示例：同一组数据，尖顶与圆弧峰顶并排。
 * 取自参考站 `MountCurveDemo.tsx` 的 `chartProps`。
 */
export const MOUNT_COMPARISON: ExampleProps = {
  type: 'mount',
  categories: ['果园', '海岸', '营地', '花田'],
  series: [
    {
      name: '到访人数',
      data: [
        { name: '果园', value: 58, color: '#48a891' },
        { name: '海岸', value: 86, color: '#97bc76' },
        { name: '营地', value: 42, color: '#e4b75c' },
        { name: '花田', value: 68, color: '#ce9271' },
      ],
    },
  ],
  min: 0,
  max: 100,
  legend: false,
  showLabels: true,
  height: 240,
};

/** 概览页精选的八组示例（类型 + id），顺序与参考站一致。 */
export const SHOWCASE_PICKS = [
  { type: 'column', id: 'harvest' },
  { type: 'line', id: 'smooth' },
  { type: 'ring', id: 'composition' },
  { type: 'bar', id: 'share' },
  { type: 'radar', id: 'six-dimensions' },
  { type: 'bubble', id: 'grouped' },
  { type: 'funnel', id: 'conversion' },
  { type: 'map', id: 'islands' },
] as const;

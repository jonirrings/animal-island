/**
 * Chart 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Chart 页面。本轮只演示已移植的五种类型：
 * column / bar / line / area / pie。几何计算在 `@animal-island/core`。
 */

import { Chart, type ChartSeries } from '@animal-island/vue';
import { defineComponent, h, type VNode } from 'vue';
import { lbl } from './shared';

const months = ['一月', '二月', '三月', '四月', '五月', '六月'];

const single: ChartSeries[] = [{ name: '访问量', data: [120, 200, 150, 280, 240, 320] }];

const multi: ChartSeries[] = [
  { name: '访问量', data: [120, 200, 150, 280, 240, 320] },
  { name: '下单量', data: [40, 90, 70, 130, 110, 160] },
];

const share: ChartSeries[] = [
  {
    name: '占比',
    data: [
      { name: '苹果', value: 38 },
      { name: '梨', value: 24 },
      { name: '桃', value: 18 },
      { name: '葡萄', value: 20 },
    ],
  },
];

/** 带缺测的折线：第三个月没有数据，线要断开。 */
const withGap: ChartSeries[] = [{ name: '日活', data: [80, 120, null, 200, 180, 260] }];

export default defineComponent({
  name: 'ChartExample',
  setup() {
    return (): VNode[] => [
      lbl('column — 默认类型，自动刻度与网格'),
      h(Chart, {
        title: '月度访问',
        series: single,
        categories: months,
        height: 240,
        ariaLabel: '月度访问柱状图',
      }),

      lbl('bar — 横向条形，适合分类名较长'),
      h(Chart, {
        type: 'bar',
        title: '月度访问（横向）',
        series: single,
        categories: months,
        height: 240,
        ariaLabel: '月度访问条形图',
      }),

      lbl('line + 多系列 — 悬停按分类聚合，图例可点掉'),
      h(Chart, {
        type: 'line',
        title: '访问与下单',
        series: multi,
        categories: months,
        height: 240,
        ariaLabel: '访问与下单折线图',
      }),

      lbl('area + smooth — 平滑曲线与半透明填充'),
      h(Chart, {
        type: 'area',
        smooth: true,
        title: '访问趋势',
        series: single,
        categories: months,
        height: 240,
        ariaLabel: '访问趋势面积图',
      }),

      lbl('stacked — 正负分开的堆叠'),
      h(Chart, {
        stacked: true,
        title: '堆叠的下单量',
        series: multi,
        categories: months,
        height: 240,
        ariaLabel: '堆叠柱状图',
      }),

      lbl('pie — 图例按数据项，扇区带占比'),
      h(Chart, {
        type: 'pie',
        title: '水果偏好',
        series: share,
        height: 280,
        ariaLabel: '水果偏好饼图',
      }),

      lbl('缺测 — null 不补零，折线在缺口处断开'),
      h(Chart, {
        type: 'line',
        title: '日活（缺测）',
        series: withGap,
        categories: months,
        height: 220,
        showLabels: true,
        ariaLabel: '日活折线图',
      }),

      lbl('loading / 空态'),
      h(Chart, {
        title: '加载中',
        series: single,
        categories: months,
        height: 180,
        loading: true,
      }),
      h(Chart, { title: '空数据', series: [], height: 180 }),

      lbl('ring / rose — 同一套扇区模型的另两种形态'),
      h(Chart, { type: 'ring', title: '环形', series: share, height: 280, ariaLabel: '环形图' }),
      h(Chart, { type: 'rose', title: '玫瑰图', series: share, height: 280, ariaLabel: '玫瑰图' }),

      lbl('radar — 多维度对比，全系列共用值域'),
      h(Chart, {
        type: 'radar',
        title: '能力对比',
        categories: ['速度', '力量', '耐力', '技巧'],
        series: [
          { name: '甲', data: [8, 6, 4, 7] },
          { name: '乙', data: [5, 9, 7, 3] },
        ],
        height: 300,
        ariaLabel: '能力雷达图',
      }),

      lbl('arcbar / gauge — 进度与仪表'),
      h(Chart, {
        type: 'arcbar',
        title: '任务完成度',
        series: [
          { name: '设计', data: [75] },
          { name: '开发', data: [40] },
        ],
        min: 0,
        max: 100,
        height: 220,
        ariaLabel: '任务完成度',
      }),
      h(Chart, {
        type: 'gauge',
        title: '当前负载',
        series: [{ name: 'CPU', data: [62] }],
        min: 0,
        max: 100,
        height: 260,
        ariaLabel: '当前负载',
      }),

      lbl('funnel — 保留阶段顺序，宽度按比例收缩'),
      h(Chart, {
        type: 'funnel',
        title: '转化漏斗',
        series: [
          {
            name: '转化',
            data: [
              { name: '曝光', value: 100 },
              { name: '点击', value: 60 },
              { name: '下单', value: 20 },
            ],
          },
        ],
        height: 280,
        ariaLabel: '转化漏斗',
      }),

      lbl('word — 确定性排版，同样的数据画出同样的词云'),
      h(Chart, {
        type: 'word',
        title: '热门标签',
        series: [
          {
            name: '词频',
            data: [
              { name: '岛屿', value: 100 },
              { name: '动物', value: 60 },
              { name: '森林', value: 30 },
              { name: '海风', value: 10 },
            ],
          },
        ],
        height: 260,
        ariaLabel: '热门标签',
      }),

      lbl('map — 只投影你给的轮廓，不内置地理数据'),
      h(Chart, {
        type: 'map',
        title: '区域分布',
        regions: [
          { name: '北岛', polygons: [[[0, 0], [2, 0], [2, 2], [0, 2]]] },
          { name: '南岛', polygons: [[[3, 0], [5, 0], [5, 2], [3, 2]]] },
        ],
        series: [
          {
            name: '人口',
            data: [
              { name: '北岛', value: 30 },
              { name: '南岛', value: 90 },
            ],
          },
        ],
        height: 260,
        ariaLabel: '区域分布',
      }),

      lbl('candle — OHLC 不自洽的整根丢弃'),
      h(Chart, {
        type: 'candle',
        title: '股价走势',
        series: [
          {
            name: '股价',
            data: [
              { name: '周一', open: 10, close: 14, low: 8, high: 16 },
              { name: '周二', open: 14, close: 11, low: 9, high: 15 },
              { name: '周三', open: 11, close: 16, low: 10, high: 18 },
            ],
          },
        ],
        height: 260,
        ariaLabel: '股价走势',
      }),

      lbl('scatter / bubble / time — 数值横轴，x 的真实间距决定位置'),
      h(Chart, {
        type: 'scatter',
        title: '散点',
        series: [
          {
            name: '样本',
            data: [
              { x: 0, y: 1, name: 'a' },
              { x: 1, y: 4, name: 'b' },
              { x: 4, y: 2, name: 'c' },
            ],
          },
        ],
        height: 220,
        ariaLabel: '散点图',
      }),
      h(Chart, {
        type: 'bubble',
        title: '气泡',
        series: [
          {
            name: '样本',
            data: [
              { x: 1, y: 1, size: 1 },
              { x: 2, y: 2, size: 4 },
              { x: 3, y: 3, size: 9 },
            ],
          },
        ],
        height: 220,
        ariaLabel: '气泡图',
      }),
      h(Chart, {
        type: 'time',
        title: '时序',
        series: [
          {
            name: '负载',
            data: [
              { x: 0, y: 10 },
              { x: 60_000, y: 30 },
              { x: 180_000, y: 20 },
            ],
          },
        ],
        height: 220,
        ariaLabel: '时序图',
      }),

      lbl('mix / mount — 混合形态与山峰'),
      h(Chart, {
        type: 'mix',
        title: '销量与趋势',
        series: [
          { name: '销量', type: 'column', data: [10, 20, 30] },
          { name: '趋势', type: 'line', data: [12, 18, 28] },
        ],
        height: 240,
        ariaLabel: '混合图',
      }),
      h(Chart, {
        type: 'mount',
        smooth: true,
        title: '山峰',
        series: single,
        categories: months,
        height: 240,
        ariaLabel: '山峰图',
      }),
    ];
  },
});

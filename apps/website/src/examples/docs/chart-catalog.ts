/**
 * 兼容入口 —— 数据已按参考站的文件划分拆到 `./chart/` 下：
 *
 *   chart/types.ts       公共类型
 *   chart/shared.ts      色板、内联样式与示例工厂
 *   chart/cartesian.ts   column / bar / line / area / mount / mix
 *   chart/polar.ts       pie / ring / rose / radar / arcbar / gauge
 *   chart/specialty.ts   scatter / bubble / funnel / word / candle / time / map
 *   chart/props.ts       exampleProps、地图轮廓、山峰对照、精选
 *   chart/pages.ts       19 种类型的名称与说明
 *
 * 拆开是为了与参考站一一对应，方便逐文件比对示例内容。这里只做转发，
 * 不保留任何数据，避免两处定义漂移。
 */
export * from './chart/index';

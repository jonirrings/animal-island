/**
 * Chart 示例数据的汇总入口 —— 与参考站 `ChartGalleryDemo.tsx` 里的 `EXAMPLES`
 * 常量对应：三种分组按类型合并成一张「类型 → 4 组示例」的表。
 *
 * 与参考站的两处差异，都是因为对应能力尚未移植：
 *   - 参考站 candle 页最前面的 `candleMarketExample` 带 `defaultCandleFeatures:
 *     'advanced'`（成交量副图 + 5 期均线 + 手绘趋势线）；这里保留了同一份 30 日
 *     数据，只是没有那个 prop，因此画面是纯 K 线；
 *   - `gauge` / `arcbar` 的 `ReadingAnimationDemo` 在原版里还能选动画时长，依赖
 *     `gaugeNeedleAnimation` / `arcbarAnimation`；这里只保留「切换读数」。
 */

import { cartesianExamples } from './cartesian';
import { polarExamples } from './polar';
import { SHOWCASE_PICKS } from './props';
import { specialtyExamples } from './specialty';
import { CHART_TYPE_NAMES, type ChartGalleryExample, type ChartTypeName } from './types';

export { candleMarketExample } from './candle-market';

export { CHART_PAGES, pageOf } from './pages';
export { CHART_TYPE_NAMES } from './types';
export type {
  ChartExampleProps,
  ChartGalleryExample,
  ChartMapRegion,
  ChartSeries,
  ChartStyle,
  ChartTypeName,
} from './types';
export {
  blossomSurface,
  creamSurface,
  flowers,
  forest,
  formatMinutes,
  formatPercent,
  formatTemperature,
  formatterSource,
  meadow,
  mintSurface,
  sunset,
} from './shared';
export {
  EDGE_CASE,
  EDGE_TYPES,
  MOUNT_COMPARISON,
  SHOWCASE_PICKS,
  exampleProps,
  regions,
  type ExampleProps,
} from './props';

/** 类型 → 4 组样式示例。19 种类型必须都有，缺一项就抛错。 */
export const GALLERY: Record<ChartTypeName, readonly ChartGalleryExample[]> = buildGallery();

function buildGallery(): Record<ChartTypeName, readonly ChartGalleryExample[]> {
  const merged: Partial<Record<ChartTypeName, readonly ChartGalleryExample[]>> = {
    ...cartesianExamples,
    ...polarExamples,
    ...specialtyExamples,
  };

  const missing = CHART_TYPE_NAMES.filter((type) => !merged[type]?.length);
  if (missing.length) {
    throw new Error(`[chart] 这些类型没有样式示例：${missing.join(', ')}`);
  }
  return merged as Record<ChartTypeName, readonly ChartGalleryExample[]>;
}

/** 取某个类型的示例组；顺手校验数量，避免漏写。 */
export function galleryOf(type: ChartTypeName): readonly ChartGalleryExample[] {
  const list = GALLERY[type];
  if (list.length !== 4) {
    throw new Error(`[chart] ${type} 应有 4 组样式示例，实际 ${list.length} 组`);
  }
  return list;
}

/** 概览页精选：按 `SHOWCASE_PICKS` 的（类型, id）取实际配置。 */
export function showcaseExamples(): ChartGalleryExample[] {
  return SHOWCASE_PICKS.map(({ type, id }) => {
    const found = GALLERY[type].find((item) => item.id === id);
    if (!found) throw new Error(`[chart] 精选引用了不存在的示例 ${type}/${id}`);
    return found;
  });
}

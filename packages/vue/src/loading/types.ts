import type { VNodeChild } from 'vue';

export type LoadingType = 'snow' | 'circle';

export interface LoadingProps {
  /** 加载屏形态，默认 `snow`（全屏落雪）；`circle` 为帆船 + 圆形扩散 */
  type?: LoadingType;
  /** 是否显示；改回 `false` 时按 `fadeDuration` 渐变消失 */
  active?: boolean;
  /** `circle` 形态下是否渲染帆船，`false` 时只留遮罩 */
  showBoat?: boolean;
  /** 中央提示文字；不传时只给读屏保留「加载中」 */
  tip?: VNodeChild;
  /** 延迟显示（毫秒），避免加载过快时闪一下；0 表示立即显示 */
  delay?: number;
  /** 渐变消失时长（秒）；`circle` 形态下同时是圆形扩散的时长 */
  fadeDuration?: number;
  /** 全屏层级，默认 3000 */
  zIndex?: number;
}

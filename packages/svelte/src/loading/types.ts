import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

export type LoadingType = 'snow' | 'circle';

export interface LoadingProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** 加载屏形态，默认 `snow`（全屏落雪）；`circle` 为帆船 + 圆形扩散 */
  type?: LoadingType;
  /** 是否显示；改回 `false` 时按 `fadeDuration` 渐变消失 */
  active?: boolean;
  /** `circle` 形态下是否渲染帆船，`false` 时只留遮罩 */
  showBoat?: boolean;
  /** 中央提示文字；不传时只给读屏保留「加载中」 */
  tip?: Snippet | string;
  /** 延迟显示（毫秒），避免加载过快时闪一下；0 表示立即显示 */
  delay?: number;
  /** 渐变消失时长（秒）；`circle` 形态下同时是圆形扩散的时长 */
  fadeDuration?: number;
  /** 全屏层级，默认 3000 */
  zIndex?: number;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
  /** Svelte 惯用的 class 属性，与 className 同样排在内置类名之后 */
  class?: string;
}

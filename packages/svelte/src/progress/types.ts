import type { HTMLAttributes } from 'svelte/elements';

export type ProgressSize = 'small' | 'middle' | 'large';
export type ProgressInfoPosition = 'inside' | 'right' | 'top';
export type ProgressVariant = 'sweet-corner' | 'forest-grove' | 'starry-camp' | 'coffee-break';
export type ProgressTone = 'mint' | 'yellow' | 'green' | 'brown' | 'pink';

export interface ProgressProps extends Omit<HTMLAttributes<HTMLDivElement>, 'color'> {
  /** 当前百分比，0–100 */
  percent: number;
  /** 尺寸 */
  size?: ProgressSize;
  /** fill 背景场景图；只输出 data-scene，图片走 --animal-scene-* 变量 */
  variant?: ProgressVariant;
  /** 预设配色；mint 为默认渐变。variant / color 优先于它 */
  tone?: ProgressTone;
  /** 自定义 fill 颜色 */
  color?: string;
  /** 是否在 fill 上叠加波浪装饰 */
  wave?: boolean;
  /** 波浪是否播放 */
  animated?: boolean;
  /** 是否显示百分比文字 */
  showInfo?: boolean;
  /** 自定义文字格式化 */
  infoFormat?: (percent: number) => string;
  /** 百分比文字位置 */
  infoPosition?: ProgressInfoPosition;
  /** fill 宽度动画时长（秒），0 = 不动画 */
  duration?: number;
  /** progressbar 的无障碍标签 */
  ariaLabel?: string;
  /** 关联外部可见标题的 id */
  ariaLabelledby?: string;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
}

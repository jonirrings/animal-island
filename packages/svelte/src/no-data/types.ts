import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

export type NoDataSize = 'small' | 'medium' | 'large';

export type NoDataVariant = 'default' | 'search' | 'simple';

export interface NoDataProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  /** 展示风格，默认 default */
  variant?: NoDataVariant;
  /** 尺寸，默认 medium */
  size?: NoDataSize;
  /** 标题，null / false 隐藏；缺省按 variant 取默认文案 */
  title?: Snippet | string | null | false;
  /** 说明内容，null / false 隐藏 */
  description?: Snippet | string | null | false;
  /** 自定义装饰图标；null / false 隐藏 */
  icon?: Snippet | null | false;
  /** 操作区，推荐放置 Button；优先于 children */
  extra?: Snippet | string | null | false;
  /** 操作区的简写 */
  children?: Snippet;
  /** 显示奶油色背景与沙色虚线边框，默认 false */
  bordered?: boolean;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
}

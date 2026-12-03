import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

export type AvatarShape = 'circle' | 'square';
export type AvatarSize = 'small' | 'middle' | 'large';

export interface AvatarProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** 形状 */
  shape?: AvatarShape;
  /** 预设尺寸或任意像素值 */
  size?: number | AvatarSize;
  /** 图片地址；为空或加载失败时回退到图标 / 文字 */
  src?: string;
  /** 图片替代文本 */
  alt?: string;
  /** 图标占位；未传时用默认用户图标 */
  icon?: Snippet;
  /** 文字与边界的间距，超宽时按此缩放 */
  gap?: number;
  /** 图片加载失败回调；返回 false 可阻止回退 */
  onError?: () => boolean;
  /** 文字头像内容（snippet 不透明，有内容即按文字处理） */
  children?: Snippet;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
}

export interface AvatarGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** 子头像列表；Svelte 的 snippet 不透明，必须显式给数组才能切片 */
  items?: Snippet[];
  /** 最多显示的个数，超出折叠为 +N */
  maxCount?: number;
  /** 折叠项的自定义样式 */
  maxStyle?: string;
  /** 组级尺寸，子级未指定时生效 */
  size?: number | AvatarSize;
  /** 组级形状，子级未指定时生效 */
  shape?: AvatarShape;
  /** 叠放间距 */
  gap?: number;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
}

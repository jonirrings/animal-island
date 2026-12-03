import type { InjectionKey, VNode } from 'vue';

export type AvatarShape = 'circle' | 'square';
export type AvatarSize = 'small' | 'middle' | 'large';

export interface AvatarProps {
  /** 形状 */
  shape?: AvatarShape;
  /** 预设尺寸或任意像素值 */
  size?: number | AvatarSize;
  /** 图片地址；为空或加载失败时回退到图标 / 文字 */
  src?: string;
  /** 图片替代文本 */
  alt?: string;
  /** 图标占位；未传时用默认用户图标 */
  icon?: VNode;
  /** 文字与边界的间距，超宽时按此缩放 */
  gap?: number;
  /** 图片加载失败回调；返回 false 可阻止回退 */
  onError?: () => boolean;
}

export interface AvatarGroupProps {
  /** 最多显示的个数，超出折叠为 +N */
  maxCount?: number;
  /** 折叠项的自定义样式 */
  maxStyle?: Record<string, string>;
  /** 组级尺寸，子级未指定时生效 */
  size?: number | AvatarSize;
  /** 组级形状，子级未指定时生效 */
  shape?: AvatarShape;
  /** 叠放间距 */
  gap?: number;
}

export interface AvatarGroupContext {
  size?: number | AvatarSize;
  shape?: AvatarShape;
}

export const avatarGroupKey: InjectionKey<AvatarGroupContext> = Symbol('animal-avatar-group');

import type { Snippet } from 'svelte';
import type { HTMLButtonAttributes } from 'svelte/elements';

export type ButtonType = 'primary' | 'default' | 'dashed' | 'text' | 'link';
export type ButtonSize = 'small' | 'middle' | 'large';
export type ButtonHTMLType = 'submit' | 'reset' | 'button';

export interface ButtonProps extends Omit<HTMLButtonAttributes, 'type' | 'children'> {
  /** 按钮类型 */
  type?: ButtonType;
  /** 按钮尺寸 */
  size?: ButtonSize;
  /** 危险按钮 */
  danger?: boolean;
  /** 幽灵按钮（透明背景） */
  ghost?: boolean;
  /** 块级按钮 */
  block?: boolean;
  /** 加载状态；状态走 data-loading，不产生 --loading 类名 */
  loading?: boolean;
  /** 图标 */
  icon?: Snippet | string;
  /** 原生 button type */
  htmlType?: ButtonHTMLType;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
  children?: Snippet | string;
}

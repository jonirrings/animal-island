import type { VNodeChild } from 'vue';

export type ButtonType = 'primary' | 'default' | 'dashed' | 'text' | 'link';
export type ButtonSize = 'small' | 'middle' | 'large';
export type ButtonHTMLType = 'submit' | 'reset' | 'button';

export interface ButtonProps {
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
  /** 禁用状态；同时输出原生 disabled 与 data-disabled */
  disabled?: boolean;
  /** 图标（字符串 / number / VNode） */
  icon?: VNodeChild;
  /** 原生 button type */
  htmlType?: ButtonHTMLType;
}

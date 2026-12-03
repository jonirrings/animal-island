import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

export type RadioSize = 'small' | 'middle' | 'large';
export type RadioDirection = 'horizontal' | 'vertical';

export interface RadioOption {
  /** 选项标签 */
  label: Snippet | string;
  /** 选项值 */
  value: string | number;
  /** 是否禁用该选项 */
  disabled?: boolean;
}

export interface RadioProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** 选中的值（受控） */
  value?: string | number;
  /** 默认选中的值 */
  defaultValue?: string | number;
  /** 选项列表 */
  options: RadioOption[];
  /** 尺寸 */
  size?: RadioSize;
  /** 禁用整组 */
  disabled?: boolean;
  /** 布局方向 */
  direction?: RadioDirection;
  /** 变化回调 */
  onChange?: (value: string | number) => void;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
  /** Svelte 惯用的 class 属性，与 className 同样排在内置类名之后 */
  class?: string;
}

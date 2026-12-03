import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

export type CheckboxSize = 'small' | 'middle' | 'large';
export type CheckboxDirection = 'horizontal' | 'vertical';

export interface CheckboxOption {
  /** 选项标签 */
  label: Snippet | string;
  /** 选项值 */
  value: string | number;
  /** 是否禁用该选项 */
  disabled?: boolean;
}

export interface CheckboxProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** 选中的值列表（受控） */
  value?: Array<string | number>;
  /** 默认选中的值列表 */
  defaultValue?: Array<string | number>;
  /** 选项列表 */
  options: CheckboxOption[];
  /** 尺寸 */
  size?: CheckboxSize;
  /** 禁用整组 */
  disabled?: boolean;
  /** 布局方向 */
  direction?: CheckboxDirection;
  /** 变化回调，参数是变更后的完整值列表 */
  onChange?: (values: Array<string | number>) => void;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
  /** Svelte 惯用的 class 属性，与 className 同样排在内置类名之后 */
  class?: string;
}

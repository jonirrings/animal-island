import type { VNodeChild } from 'vue';

export type CheckboxSize = 'small' | 'middle' | 'large';

export interface CheckboxOption {
  /** 选项标签 */
  label: VNodeChild;
  /** 选项值 */
  value: string | number;
  /** 是否禁用该选项 */
  disabled?: boolean;
}

export interface CheckboxProps {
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
  direction?: 'horizontal' | 'vertical';
}

export interface CheckboxEmits {
  /** 变化回调，参数是变更后的完整值列表 */
  (e: 'change', values: Array<string | number>): void;
}

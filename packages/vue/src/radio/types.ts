import type { VNodeChild } from 'vue';

export type RadioSize = 'small' | 'middle' | 'large';

export interface RadioOption {
  /** 选项标签 */
  label: VNodeChild;
  /** 选项值 */
  value: string | number;
  /** 是否禁用该选项 */
  disabled?: boolean;
}

export interface RadioProps {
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
  direction?: 'horizontal' | 'vertical';
}

export interface RadioEmits {
  /** 变化回调 */
  (e: 'change', value: string | number): void;
}

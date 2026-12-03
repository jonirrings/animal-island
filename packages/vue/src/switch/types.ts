import type { VNodeChild } from 'vue';

export type SwitchSize = 'small' | 'default';

export interface SwitchProps {
  /** 是否选中（受控） */
  checked?: boolean;
  /** 默认是否选中 */
  defaultChecked?: boolean;
  /** 尺寸 */
  size?: SwitchSize;
  /** 禁用 */
  disabled?: boolean;
  /** 加载状态 */
  loading?: boolean;
  /** 选中时文案 */
  checkedChildren?: VNodeChild;
  /** 未选中时文案 */
  unCheckedChildren?: VNodeChild;
  /** root 的 aria-label */
  ariaLabel?: string;
  /** root 的 aria-labelledby */
  ariaLabelledby?: string;
}

export interface SwitchEmits {
  /** 变化回调 */
  (e: 'change', checked: boolean): void;
}

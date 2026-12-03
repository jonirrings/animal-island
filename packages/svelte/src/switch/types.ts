import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

export type SwitchSize = 'small' | 'default';

export interface SwitchProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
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
  checkedChildren?: Snippet | string;
  /** 未选中时文案 */
  unCheckedChildren?: Snippet | string;
  /** 变化回调 */
  onChange?: (checked: boolean) => void;
  /** 开关的无障碍名 */
  ariaLabel?: string;
  /** 开关的无障碍名（指向外部元素） */
  ariaLabelledby?: string;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
  /** Svelte 惯用的 class 属性，与 className 同样排在内置类名之后 */
  class?: string;
}

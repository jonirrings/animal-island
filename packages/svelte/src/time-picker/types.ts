import type { DeepPartial, Messages } from '@animal-island/messages';
import type { HTMLAttributes } from 'svelte/elements';

export type TimePickerSize = 'small' | 'middle' | 'large';

export type TimePickerStatus = 'error' | 'warning';

export interface TimePickerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onchange' | 'value'> {
  /** 当前时间 `HH:mm:ss`；清空态传 null */
  value?: string | null;
  /** 非受控的初始时间 */
  defaultValue?: string | null;
  /** 值变化回调；清空时收到 null */
  onChange?: (value: string | null) => void;
  /** 未选中时的提示文案；缺省取 messages.placeholder */
  placeholder?: string;
  /** 禁用全部交互 */
  disabled?: boolean;
  /** 有值时显示清除按钮 */
  allowClear?: boolean;
  /** 触发区高度与字号 */
  size?: TimePickerSize;
  /** 校验状态 */
  status?: TimePickerStatus;
  /** 展示格式；含裸 ss 时显示秒列 */
  format?: string;
  /** 小时列步进 */
  hourStep?: number;
  /** 分钟列步进 */
  minuteStep?: number;
  /** 秒列步进 */
  secondStep?: number;
  /** 展开状态（受控） */
  open?: boolean;
  /** 展开状态变化 */
  onOpenChange?: (open: boolean) => void;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['time-picker']>;
  /** 无可见 label 时的无障碍名 */
  ariaLabel?: string;
  /** 关联外部可见 label 的 id */
  ariaLabelledby?: string;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
  /** Svelte 惯用的 class 属性，与 className 同样排在内置类名之后 */
  class?: string;
}

import type { DeepPartial, Messages } from '@animal-island/messages';

export type TimePickerSize = 'small' | 'middle' | 'large';

export type TimePickerStatus = 'error' | 'warning';

export interface TimePickerProps {
  /** 当前时间 `HH:mm:ss`；清空态传 null（v-model:value） */
  value?: string | null;
  /** 非受控的初始时间 */
  defaultValue?: string | null;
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
  /** 展开状态（受控，v-model:open） */
  open?: boolean;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['time-picker']>;
  /** 无可见 label 时的无障碍名 */
  ariaLabel?: string;
  /** 关联外部可见 label 的 id */
  ariaLabelledby?: string;
  /** 使用方类名，追加在 root 类名之后 */
  className?: string;
}

export interface TimePickerEmits {
  /** v-model:value */
  (e: 'update:value', value: string | null): void;
  /** 值变化；清空时收到 null */
  (e: 'change', value: string | null): void;
  /** v-model:open */
  (e: 'update:open', open: boolean): void;
  /** 展开状态变化 */
  (e: 'openChange', open: boolean): void;
}

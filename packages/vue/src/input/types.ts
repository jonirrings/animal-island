import type { DeepPartial, Messages } from '@animal-island/messages';
import type { VNodeChild } from 'vue';

export type InputSize = 'small' | 'middle' | 'large';
export type InputStatus = 'error' | 'warning';

export interface InputProps {
  /** 非受控初值；受控请用 v-model */
  defaultValue?: string;
  /** 尺寸 */
  size?: InputSize;
  /** 前缀内容 */
  prefix?: VNodeChild;
  /** 后缀内容 */
  suffix?: VNodeChild;
  /** 允许清除 */
  allowClear?: boolean;
  /** 校验状态 */
  status?: InputStatus;
  /** 显示底部投影 */
  shadow?: boolean;
  /** 禁用 */
  disabled?: boolean;
  /** 占位符 */
  placeholder?: string;
  /** 输入类型 */
  type?: string;
  /** 只读 */
  readonly?: boolean;
  /** 最大长度 */
  maxLength?: number;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['input']>;
}

export interface InputEmits {
  (e: 'change', value: string, event: Event): void;
  (e: 'clear'): void;
}

export type InputSlot = () => VNodeChild;

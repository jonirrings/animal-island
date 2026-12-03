import type { DeepPartial, Messages } from '@animal-island/messages';
import type { Snippet } from 'svelte';
import type { HTMLInputAttributes } from 'svelte/elements';

export type InputSize = 'small' | 'middle' | 'large';
export type InputStatus = 'error' | 'warning';

export interface InputProps
  extends Omit<HTMLInputAttributes, 'size' | 'value' | 'prefix' | 'onchange' | 'children'> {
  /** 受控值，支持 bind:value；不传即为非受控 */
  value?: string;
  /** 非受控初值 */
  defaultValue?: string;
  /** 尺寸 */
  size?: InputSize;
  /** 前缀内容 */
  prefix?: Snippet;
  /** 后缀内容 */
  suffix?: Snippet;
  /** 允许清除 */
  allowClear?: boolean;
  /** 校验状态 */
  status?: InputStatus;
  /** 显示底部投影 */
  shadow?: boolean;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['input']>;
  /** 值变化；语义是「值变了」 */
  onChange?: (value: string, event: Event) => void;
  /** 清除回调 */
  onClear?: () => void;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
}

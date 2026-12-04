import type { TimeLocale } from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import type { HTMLAttributes } from 'svelte/elements';

export type DatePickerSize = 'small' | 'middle' | 'large';
export type DatePickerStatus = 'error' | 'warning';
export type DatePickerValue = string | [string, string] | null;

export interface DatePickerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onchange' | 'defaultValue'> {
  /** 当前值：日期 `YYYY-MM-DD`，月份 `YYYY-MM`，范围 `[开始, 结束]`；清空为 null */
  value?: DatePickerValue;
  /** 非受控的初始值 */
  defaultValue?: DatePickerValue;
  /** 值变化回调；清空收到 null */
  onChange?: (value: DatePickerValue) => void;
  /** 范围模式：双月面板 */
  range?: boolean;
  /** 选择粒度 */
  picker?: 'date' | 'month';
  /** 未选中时的提示文案 */
  placeholder?: string;
  /** 禁用全部交互 */
  disabled?: boolean;
  /** 有值时显示清除按钮 */
  allowClear?: boolean;
  /** 触发区高度与字号 */
  size?: DatePickerSize;
  /** 校验状态 */
  status?: DatePickerStatus;
  /** 展示格式；缺省按 picker 决定 */
  format?: string;
  /** 禁用某日 */
  disabledDate?: (date: Date) => boolean;
  /** 展开状态（受控） */
  open?: boolean;
  /** 展开状态变化 */
  onOpenChange?: (open: boolean) => void;
  /** 面板底部显示「今天」 */
  showToday?: boolean;
  /** 星期与年月标签的语言 */
  locale?: TimeLocale;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['date-picker']>;
  /** 无可见 label 时的无障碍名 */
  ariaLabel?: string;
  /** 关联外部可见 label 的 id */
  ariaLabelledby?: string;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
  /** Svelte 惯用的 class 属性，与 className 同样排在内置类名之后 */
  class?: string;
}

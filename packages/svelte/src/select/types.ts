import type { DeepPartial, Messages } from '@animal-island/messages';
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

export interface SelectOption {
  key: string;
  label: string;
}

export type SelectVariant = 'default' | 'game';

export interface SelectProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onchange' | 'value'> {
  /** 选项列表 */
  options: SelectOption[];
  /** 当前值（受控） */
  value?: string;
  /** 非受控的初始值 */
  defaultValue?: string;
  /** 值变化回调 */
  onChange?: (key: string) => void;
  /** 未选中时的提示文案；缺省取 messages.placeholder */
  placeholder?: string;
  /** 禁用全部交互 */
  disabled?: boolean;
  /** default 正下方展开；game 贴触发区侧边弹出 */
  variant?: SelectVariant;
  /** 悬停时显示清除按钮 */
  allowClear?: boolean;
  /** 点击清除时触发 */
  onClear?: () => void;
  /** 触发区变成输入框，输入即过滤 */
  showSearch?: boolean;
  /** 过滤规则 */
  filterOption?: boolean | ((inputValue: string, option: SelectOption) => boolean);
  /** filterOption 为 true 时参与匹配的字段 */
  optionFilterProp?: 'key' | 'label';
  /** 搜索词变化 */
  onSearch?: (value: string) => void;
  /** 无匹配时的内容；缺省取 messages.notFound */
  notFoundContent?: Snippet | string;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['select']>;
  /** 无可见 label 时的无障碍名 */
  ariaLabel?: string;
  /** 关联外部可见 label 的 id */
  ariaLabelledby?: string;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
  /** Svelte 惯用的 class 属性，与 className 同样排在内置类名之后 */
  class?: string;
}

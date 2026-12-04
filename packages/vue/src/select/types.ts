import type { DeepPartial, Messages } from '@animal-island/messages';
import type { VNode } from 'vue';

export interface SelectOption {
  key: string;
  label: string;
}

export type SelectVariant = 'default' | 'game';

export interface SelectProps {
  /** 选项列表 */
  options: SelectOption[];
  /** 当前值（受控，v-model:value） */
  value?: string;
  /** 非受控的初始值 */
  defaultValue?: string;
  /** 未选中时的提示文案；缺省取 messages.placeholder */
  placeholder?: string;
  /** 禁用全部交互 */
  disabled?: boolean;
  /** default 正下方展开；game 贴触发区侧边弹出 */
  variant?: SelectVariant;
  /** 悬停时显示清除按钮 */
  allowClear?: boolean;
  /** 触发区变成输入框，输入即过滤 */
  showSearch?: boolean;
  /** 过滤规则 */
  filterOption?: boolean | ((inputValue: string, option: SelectOption) => boolean);
  /** filterOption 为 true 时参与匹配的字段 */
  optionFilterProp?: 'key' | 'label';
  /** 无匹配时的内容；缺省取 messages.notFound */
  notFoundContent?: string | VNode;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['select']>;
  /** 无可见 label 时的无障碍名 */
  ariaLabel?: string;
  /** 关联外部可见 label 的 id */
  ariaLabelledby?: string;
  /** 使用方类名，追加在 root 类名之后 */
  className?: string;
}

export interface SelectEmits {
  /** v-model:value */
  (e: 'update:value', value: string): void;
  /** 值变化 */
  (e: 'change', value: string): void;
  /** 清空 */
  (e: 'clear'): void;
  /** 搜索词变化；收起时以空串通知 */
  (e: 'search', query: string): void;
}

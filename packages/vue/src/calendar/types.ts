import type { TimeLocale } from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
export type CalendarColor = 'teal' | 'amber' | 'coral' | 'green' | 'purple';

/** 日历事项：单日只传 start，跨天再传 end。 */
export interface CalendarEvent {
  /** 事项内容；富内容用 `#event` 插槽覆盖 */
  title: string;
  /** 开始日期 `YYYY-MM-DD` */
  start: string;
  /** 结束日期，省略时等同开始 */
  end?: string;
  /** 颜色修饰符 */
  color?: CalendarColor;
}

export interface CalendarProps {
  /** 选中的日期 `YYYY-MM-DD`（受控，v-model:value） */
  value?: string;
  /** 非受控的初始选中日期；不传时默认选中今天 */
  defaultValue?: string;
  /** 面板展示的月份 `YYYY-MM`（受控，v-model:panelValue） */
  panelValue?: string;
  /** 非受控的初始展示月份 */
  defaultPanelValue?: string;
  /** 事项列表 */
  events?: CalendarEvent[];
  /** 事项条上展示起始时间（HH:mm） */
  showEventTime?: boolean;
  /** 允许按住日期格拖到另一格创建事项 */
  draggableEvents?: boolean;
  /** 星期表头与标题的语言 */
  locale?: TimeLocale;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['calendar']>;
  /** 无可见标题时的无障碍名 */
  ariaLabel?: string;
  /** 关联外部可见 label 的 id */
  ariaLabelledby?: string;
  /** 使用方类名，追加在 root 类名之后 */
  className?: string;
}

export interface CalendarEmits {
  /** v-model:value */
  (e: 'update:value', date: string): void;
  /** 点选日期 */
  (e: 'change', date: string): void;
  /** v-model:panelValue */
  (e: 'update:panelValue', month: string): void;
  /** 面板月份变化 */
  (e: 'panelChange', month: string): void;
  /** 拖拽结束，参数为归一化后的 [开始, 结束] */
  (e: 'eventCreate', start: string, end: string): void;
}

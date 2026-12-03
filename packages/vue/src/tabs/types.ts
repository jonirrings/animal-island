import type { VNodeChild } from 'vue';

export interface TabItem {
  /** 唯一 key */
  key: string;
  /** 标签标题 */
  label: VNodeChild;
  /** 面板内容 */
  children?: VNodeChild;
}

export interface TabsProps {
  /** 标签页配置 */
  items: TabItem[];
  /** 受控激活项；优先级高于 modelValue */
  activeKey?: string;
  /** 非受控初值 */
  defaultActiveKey?: string;
  /** 激活 tab 的立体阴影，默认 true */
  shadow?: boolean;
  /** tablist 的无障碍标签 */
  ariaLabel?: string;
}

export interface TabsEmits {
  (e: 'change', key: string): void;
}

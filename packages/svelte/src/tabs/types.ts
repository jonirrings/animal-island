import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

export interface TabItem {
  /** 唯一 key */
  key: string;
  /** 标签标题（snippet 或字符串） */
  label: Snippet | string;
  /** 面板内容（snippet 或字符串） */
  children?: Snippet | string;
}

export interface TabsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** 标签页配置 */
  items: TabItem[];
  /** 受控激活项，支持 bind:activeKey */
  activeKey?: string;
  /** 非受控初值 */
  defaultActiveKey?: string;
  /** 激活 tab 的立体阴影，默认 true */
  shadow?: boolean;
  /** tablist 的无障碍标签 */
  ariaLabel?: string;
  /** 激活项变化；语义是「值变了」 */
  onChange?: (key: string) => void;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
}

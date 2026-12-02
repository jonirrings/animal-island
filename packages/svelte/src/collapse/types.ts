import type { ChangeHandler } from '@animal-island/core';
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

export interface CollapseProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** 问题标题 */
  question?: Snippet | string;
  /** 答案内容 */
  answer?: Snippet | string;
  /** 受控展开态；提供时以它为准，并支持 bind:expanded */
  expanded?: boolean;
  /** 非受控初值 */
  defaultExpanded?: boolean;
  disabled?: boolean;
  /** 展开态变化。语义是「值变了」，不是 DOM change 事件 */
  onExpandedChange?: ChangeHandler<boolean>;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
}

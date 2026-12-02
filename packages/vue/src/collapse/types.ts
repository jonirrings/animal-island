import type { ChangeDetails } from '@animal-island/core';
import type { VNodeChild } from 'vue';

export interface CollapseProps {
  /** 问题标题 */
  question?: VNodeChild;
  /** 答案内容 */
  answer?: VNodeChild;
  /** 受控展开态；提供时忽略内部状态 */
  expanded?: boolean;
  /** 非受控初值 */
  defaultExpanded?: boolean;
  disabled?: boolean;
}

/**
 * 展开态变化。语义是「值变了」，不是 DOM change 事件。
 *
 * Vue 里 `@expanded-change` / `:on-expanded-change` 都映射到这里，
 * 对应契约的 onExpandedChange 回调（参数为 (expanded, { reason })）。
 */
export interface CollapseEmits {
  (e: 'update:expanded', value: boolean): void;
  (e: 'expanded-change', value: boolean, details: ChangeDetails): void;
}

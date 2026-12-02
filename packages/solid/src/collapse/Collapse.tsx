import {
  emitChange,
  isControlled,
  resolveValue,
  toggleValue,
  type ChangeDetails,
} from '@animal-island/core';
import { FishIcon } from '@animal-island/solid-icons';
import { createMemo, createSignal, createUniqueId, untrack } from 'solid-js';
import type { JSX } from '@solidjs/web';

export interface CollapseProps {
  /** 问题标题 */
  question?: JSX.Element;
  /** 答案内容 */
  answer?: JSX.Element;
  /** 受控展开态；提供时忽略内部状态 */
  expanded?: boolean;
  /** 非受控初值 */
  defaultExpanded?: boolean;
  disabled?: boolean;
  /** 展开态变化。语义是「值变了」，不是 DOM change 事件 */
  onExpandedChange?: (expanded: boolean, details: ChangeDetails) => void;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
  style?: JSX.CSSProperties;
}

/**
 * Collapse —— L1。
 *
 * 受控/非受控走 core 的同一套解析（§6.3）：`expanded` 受控，`defaultExpanded` 为非受控初值。
 * 状态只输出在 root 上的 `data-state`，内部各 part 由样式层的后代规则驱动。
 * 受控判定放在 memo 里：Solid 2 禁止在组件函数体顶层直接读响应式值。
 */
export function Collapse(props: CollapseProps): JSX.Element {
  const [innerExpanded, setInnerExpanded] = createSignal(
    untrack(() => props.defaultExpanded ?? false),
  );
  const controlled = createMemo(() => isControlled(props.expanded));
  const current = createMemo(() => resolveValue(props.expanded, innerExpanded()));

  // createUniqueId 的值可能含冒号（CSS 选择器里要转义），只保留可安全用于
  // aria-controls / querySelector 的字符。
  const rawId = createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '');
  const instanceId = rawId || 'id';
  const headerId = `animal-collapse-${instanceId}-header`;
  const panelId = `animal-collapse-${instanceId}-panel`;

  const handleToggle = () => {
    if (props.disabled) return;
    const next = toggleValue(current());
    if (!controlled()) setInnerExpanded(next);
    emitChange(next, props.onExpandedChange);
  };

  const classes = createMemo(() =>
    ['animal-collapse', props.class ?? ''].filter(Boolean).join(' '),
  );

  return (
    <div
      class={classes()}
      style={props.style}
      data-part="root"
      data-state={current() ? 'open' : 'closed'}
      data-disabled={props.disabled ? '' : undefined}
    >
      <button
        type="button"
        id={headerId}
        class="animal-collapse__header"
        data-part="header"
        onClick={handleToggle}
        disabled={props.disabled}
        aria-expanded={current() ? 'true' : 'false'}
        aria-controls={panelId}
      >
        <span class="animal-collapse__icon" data-part="icon" aria-hidden="true">
          {current() ? '−' : '+'}
        </span>
        <span class="animal-collapse__title" data-part="title">
          {props.question}
        </span>
        <span class="animal-collapse__decoration" data-part="decoration" aria-hidden="true">
          <FishIcon size={20} />
        </span>
      </button>
      <div
        id={panelId}
        class="animal-collapse__panel"
        data-part="panel"
        role="region"
        aria-labelledby={headerId}
      >
        <div class="animal-collapse__content" data-part="content">
          {props.answer}
        </div>
      </div>
    </div>
  );
}

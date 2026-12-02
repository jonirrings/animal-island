'use client';

import {
  emitChange,
  isControlled,
  resolveValue,
  toggleValue,
  type ChangeDetails,
} from '@animal-island/core';
import { FishIcon } from '@animal-island/react-icons';
import { useId, useState, type CSSProperties, type ReactNode } from 'react';

import { cx } from '../internal/attrs.js';

export interface CollapseProps {
  /** 问题标题 */
  question?: ReactNode;
  /** 答案内容 */
  answer?: ReactNode;
  /** 受控展开态；提供时忽略内部状态 */
  expanded?: boolean;
  /** 非受控初值 */
  defaultExpanded?: boolean;
  disabled?: boolean;
  /** 展开态变化。语义是「值变了」，不是 DOM change 事件 */
  onExpandedChange?: (expanded: boolean, details: ChangeDetails) => void;
  className?: string;
  style?: CSSProperties;
}

/**
 * Collapse —— L1。
 *
 * 受控/非受控走 core 的同一套解析（§6.3）：`expanded` 受控，`defaultExpanded` 为非受控初值。
 * 状态只输出在 root 上的 `data-state`，内部各 part 由样式层的后代规则驱动。
 */
export function Collapse({
  question,
  answer,
  expanded,
  defaultExpanded = false,
  disabled = false,
  onExpandedChange,
  className,
  style,
}: CollapseProps) {
  const [innerExpanded, setInnerExpanded] = useState(defaultExpanded);
  const controlled = isControlled(expanded);
  const current = resolveValue(expanded, innerExpanded);

  // useId 会返回 `:r0:` 这类含冒号的值，冒号在 CSS 选择器与 querySelector 里要转义，
  // 这里只保留字母数字与连字符，保证 id 可以直接用于 aria-controls。
  const instanceId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const headerId = `animal-collapse-${instanceId}-header`;
  const panelId = `animal-collapse-${instanceId}-panel`;

  const handleToggle = () => {
    if (disabled) return;
    const next = toggleValue(current);
    if (!controlled) setInnerExpanded(next);
    emitChange(next, onExpandedChange);
  };

  return (
    <div
      className={cx('animal-collapse', className)}
      style={style}
      data-part="root"
      data-state={current ? 'open' : 'closed'}
      data-disabled={disabled ? '' : undefined}
    >
      <button
        type="button"
        id={headerId}
        className="animal-collapse__header"
        data-part="header"
        onClick={handleToggle}
        disabled={disabled}
        aria-expanded={current}
        aria-controls={panelId}
      >
        <span className="animal-collapse__icon" data-part="icon" aria-hidden="true">
          {current ? '−' : '+'}
        </span>
        <span className="animal-collapse__title" data-part="title">
          {question}
        </span>
        <span className="animal-collapse__decoration" data-part="decoration" aria-hidden="true">
          <FishIcon size={20} />
        </span>
      </button>
      <div
        id={panelId}
        className="animal-collapse__panel"
        data-part="panel"
        role="region"
        aria-labelledby={headerId}
      >
        <div className="animal-collapse__content" data-part="content">
          {answer}
        </div>
      </div>
    </div>
  );
}

Collapse.displayName = 'Collapse';

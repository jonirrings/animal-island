'use client';

import { isControlled, resolveValue } from '@animal-island/core';
import {
  useCallback,
  useId,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

import { cx } from '../internal/attrs.js';

export interface TabItem {
  /** 唯一 key */
  key: string;
  /** 标签标题 */
  label: ReactNode;
  /** 面板内容 */
  children?: ReactNode;
}

export interface TabsProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'onChange'> {
  /** 标签页配置 */
  items: TabItem[];
  /** 受控激活项 */
  activeKey?: string;
  /** 非受控初值 */
  defaultActiveKey?: string;
  /** 激活 tab 的立体阴影，默认 true */
  shadow?: boolean;
  /** tablist 的无障碍标签 */
  ariaLabel?: string;
  /** 激活项变化；语义是「值变了」 */
  onChange?: (key: string) => void;
}

/**
 * Tabs —— L1（tools/contracts/contracts/tabs.ts）。
 *
 * roving tabindex：整组只有一个 tab 在 Tab 序列里，方向键在组内移动并立即激活。
 * id 来自 useId，保证 SSR 与客户端一致（§5.8）。
 */
export function Tabs({
  items,
  activeKey,
  defaultActiveKey,
  shadow = true,
  ariaLabel,
  onChange,
  className,
  ...rest
}: TabsProps) {
  const [innerKey, setInnerKey] = useState(() => defaultActiveKey ?? items[0]?.key ?? '');
  const controlled = isControlled(activeKey);
  const currentKey = resolveValue(activeKey, innerKey);
  const activeItem = items.find((item) => item.key === currentKey);

  const instanceId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const tabId = (key: string) => `animal-tabs-${instanceId}-tab-${key}`;
  const panelId = (key: string) => `animal-tabs-${instanceId}-panel-${key}`;

  const tabRefs = useRef(new Map<string, HTMLButtonElement>());

  const select = useCallback(
    (key: string) => {
      if (!controlled) setInnerKey(key);
      onChange?.(key);
    },
    [controlled, onChange],
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const { key } = event;
    if (key !== 'ArrowRight' && key !== 'ArrowLeft' && key !== 'Home' && key !== 'End') return;

    event.preventDefault();
    const index = items.findIndex((item) => item.key === currentKey);
    if (index < 0) return;

    let nextIndex = index;
    if (key === 'ArrowRight') nextIndex = (index + 1) % items.length;
    else if (key === 'ArrowLeft') nextIndex = (index - 1 + items.length) % items.length;
    else if (key === 'Home') nextIndex = 0;
    else nextIndex = items.length - 1;

    const nextKey = items[nextIndex]?.key;
    if (nextKey === undefined) return;

    select(nextKey);
    tabRefs.current.get(nextKey)?.focus();
  };

  return (
    <div
      {...rest}
      data-part="root"
      data-shadow={shadow ? '' : undefined}
      className={cx('animal-tabs', className)}
    >
      <div
        data-part="list"
        className="animal-tabs__list"
        role="tablist"
        aria-label={ariaLabel}
        aria-orientation="horizontal"
        onKeyDown={handleKeyDown}
      >
        {items.map((item) => {
          const selected = item.key === currentKey;
          return (
            <button
              key={item.key}
              ref={(element) => {
                if (element) tabRefs.current.set(item.key, element);
                else tabRefs.current.delete(item.key);
              }}
              id={tabId(item.key)}
              type="button"
              data-part="tab"
              className="animal-tabs__tab"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId(item.key)}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(item.key)}
            >
              <span data-part="tabIcon" className="animal-tabs__tab-icon" aria-hidden="true">
                {selected ? '●' : '○'}
              </span>
              <span data-part="tabLabel" className="animal-tabs__tab-label">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
      <div
        data-part="panel"
        className="animal-tabs__panel"
        role="tabpanel"
        id={activeItem ? panelId(activeItem.key) : undefined}
        aria-labelledby={activeItem ? tabId(activeItem.key) : undefined}
        tabIndex={0}
      >
        <div data-part="panelInner" className="animal-tabs__panel-inner">
          {activeItem?.children}
        </div>
      </div>
    </div>
  );
}

Tabs.displayName = 'Tabs';

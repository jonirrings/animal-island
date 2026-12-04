'use client';

import { focusInto, pushBackground, trapTabKey } from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

import { Cursor } from '../cursor/Cursor.js';
import { cx } from '../internal/attrs.js';
import { useEnvironment, useScopedMessages } from '../internal/environment.js';
import { bodyScrollLock } from '../internal/scroller.js';

export type DrawerPlacement = 'left' | 'right' | 'top' | 'bottom';

export interface DrawerProps {
  /** 是否可见 */
  open: boolean;
  /** 标题；提供时作为 aria-labelledby 的目标，并显示关闭按钮 */
  title?: ReactNode;
  /** 滑入方向 */
  placement?: DrawerPlacement;
  /** 面板宽度（left / right 生效） */
  width?: number | string;
  /** 面板高度（top / bottom 生效） */
  height?: number | string;
  /** 点击遮罩关闭 */
  maskClosable?: boolean;
  /** 打开时把页面主体缩小，制造景深 */
  pushBackground?: boolean;
  /** 底部区域；不传或 null 都不渲染 */
  footer?: ReactNode | null;
  /** 请求关闭（遮罩 / Esc / 关闭按钮） */
  onClose?: () => void;
  /** 遮罩层内联样式 */
  maskStyle?: CSSProperties;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['drawer']>;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

/**
 * Drawer —— L2（tools/contracts/contracts/drawer.ts）。
 *
 * 面板始终留在 DOM 里：关闭态由 placement 的 translate 定义，打开时覆盖为 none，
 * 退场动画因此能反向播放（存量行为）。关闭态用 aria-hidden + inert 排除。
 *
 * portal 内容延迟到挂载后再渲染：服务端没有 document，若首帧直接返回 portal，
 * 客户端水合会看到服务端没有的节点。
 */
export function Drawer({
  open,
  title,
  placement = 'right',
  width = 378,
  height = 300,
  maskClosable = true,
  pushBackground: shouldPush = true,
  footer,
  onClose,
  maskStyle,
  messages,
  className,
  style,
  children,
}: DrawerProps) {
  const environment = useEnvironment();
  const text = useScopedMessages('drawer', messages);
  const [mounted, setMounted] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  const instanceId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const titleId = `animal-drawer-${instanceId}-title`;

  useEffect(() => {
    setMounted(true);
  }, []);

  // 焦点进入 / 归还 + 滚动锁。
  useEffect(() => {
    if (!open) return undefined;
    previouslyFocused.current = (document.activeElement as HTMLElement | null) ?? null;
    bodyScrollLock.lock();
    const timer = window.setTimeout(() => focusInto(dialogRef.current), 0);
    return () => {
      window.clearTimeout(timer);
      bodyScrollLock.unlock();
      previouslyFocused.current?.focus?.();
    };
  }, [open]);

  // Esc 关闭 + Tab 焦点陷阱。
  useEffect(() => {
    if (!open) return undefined;
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose?.();
        return;
      }
      trapTabKey(event, { getRoot: () => dialogRef.current });
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  // 背景下沉。portal 根带 data-animal-drawer-portal，必须跳过：
  // 它内部的 mask / panel 是 fixed，给外层加 transform 会成为它们的包含块。
  useEffect(() => {
    if (!open || !shouldPush) return undefined;
    return pushBackground({
      isIgnored: (element) => element.hasAttribute('data-animal-drawer-portal'),
    });
  }, [open, shouldPush]);

  if (!mounted) return null;

  const container = environment.container ?? document.body;
  const horizontal = placement === 'left' || placement === 'right';
  const panelStyle: CSSProperties = {
    ...(horizontal
      ? { width: typeof width === 'number' ? `${width}px` : width }
      : { height: typeof height === 'number' ? `${height}px` : height }),
    ...style,
  };

  const state = open ? 'open' : 'closed';

  const handleMaskClick = () => {
    if (maskClosable) onClose?.();
  };

  const handlePanelClick = (event: MouseEvent<HTMLDivElement>) => {
    // 内部行为：阻止冒泡到遮罩，点内容不会触发关闭。
    event.stopPropagation();
  };

  return createPortal(
    <div data-animal-drawer-portal>
      <Cursor>
        <div
          data-part="mask"
          className="animal-drawer__mask"
          data-state={state}
          style={maskStyle}
          aria-hidden={!open}
          inert={open ? undefined : true}
          onClick={handleMaskClick}
        >
          <div
            ref={dialogRef}
            data-part="root"
            className={cx('animal-drawer', `animal-drawer--${placement}`, className)}
            data-state={state}
            style={panelStyle}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title != null ? titleId : undefined}
            aria-hidden={!open}
            inert={open ? undefined : true}
            tabIndex={-1}
            onClick={handlePanelClick}
          >
            {title != null && (
              <div data-part="header" className="animal-drawer__header">
                <div data-part="title" className="animal-drawer__title" id={titleId}>
                  {title}
                </div>
                <button
                  type="button"
                  data-part="close"
                  className="animal-drawer__close"
                  aria-label={text.closeAria}
                  onClick={onClose}
                >
                  ×
                </button>
              </div>
            )}
            <div data-part="body" className="animal-drawer__body">
              {children}
            </div>
            {footer != null && (
              <div data-part="footer" className="animal-drawer__footer">
                {footer}
              </div>
            )}
          </div>
        </div>
      </Cursor>
    </div>,
    container,
  );
}

Drawer.displayName = 'Drawer';

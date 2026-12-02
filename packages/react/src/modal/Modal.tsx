'use client';

import { focusInto, trapTabKey } from '@animal-island/core';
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

import { Button } from '../button/Button.js';
import { Cursor } from '../cursor/Cursor.js';
import { useEnvironment, useScopedMessages } from '../internal/environment.js';
import { bodyScrollLock } from '../internal/scroller.js';
import { Typewriter } from '../typewriter/Typewriter.js';
import { cx } from '../internal/attrs.js';

export type ModalVariant = 'default' | 'game';

export interface ModalProps {
  /** 是否可见 */
  open: boolean;
  /** 默认 game；游戏化外形用 clip-path 绘制 */
  variant?: ModalVariant;
  title?: ReactNode;
  width?: number | string;
  /** 点击遮罩关闭 */
  maskClosable?: boolean;
  /**
   * 底部区域三态（§4.4）：
   * 不传 = 渲染默认取消/确定；`null` = 不渲染；node = 自定义
   */
  footer?: ReactNode | null;
  onClose?: () => void;
  onOk?: () => void;
  /** 打字机每字间隔 (ms) */
  typeSpeed?: number;
  typewriter?: boolean;
  maskStyle?: CSSProperties;
  /** 覆盖内置文案（优先级高于 LocaleProvider） */
  messages?: DeepPartial<Messages['modal']>;
  className?: string;
  style?: CSSProperties;
  onClick?: (event: MouseEvent<HTMLDivElement>) => void;
  children?: ReactNode;
}

// game 变体用的异形外框。与旧版保持一致的内联 SVG clip-path。
function ClipDef() {
  return (
    <svg className="animal-modal__svg-defs" aria-hidden="true">
      <clipPath id="animal-modal-clip" clipPathUnits="objectBoundingBox">
        <path d="M0.501,0.005 L0.523,0.005 L0.549,0.006 C0.704,0.01,0.796,0.017,0.825,0.027 L0.827,0.028 C0.872,0.045,0.939,0.044,0.978,0.17 C1,0.254,1,0.365,0.99,0.505 L0.988,0.513 C0.979,0.558,0.971,0.598,0.965,0.633 C0.956,0.689,0.979,0.77,0.964,0.865 C0.953,0.928,0.921,0.966,0.869,0.979 C0.821,0.986,0.773,0.992,0.726,0.995 L0.712,0.996 L0.694,0.997 C0.648,1,0.586,1,0.507,1 L0.501,1 L0.464,1 C0.385,1,0.325,0.998,0.283,0.995 C0.234,0.992,0.184,0.987,0.133,0.979 C0.081,0.966,0.05,0.928,0.039,0.865 C0.023,0.77,0.047,0.689,0.037,0.633 C0.031,0.595,0.023,0.552,0.013,0.505 C-0.006,0.365,-0.002,0.254,0.024,0.17 C0.064,0.045,0.13,0.045,0.174,0.028 L0.175,0.028 C0.204,0.017,0.303,0.009,0.474,0.005 L0.501,0.005" />
      </clipPath>
    </svg>
  );
}

/**
 * Modal —— L2。
 *
 * P0 用它验证：portal、焦点陷阱、Esc / 遮罩关闭、滚动锁、SSR 不崩、环境注入、
 * 以及 className / style / onClick 的合并顺序（§6.7）。
 */
export function Modal({
  open,
  variant = 'game',
  title,
  width = 520,
  maskClosable = true,
  footer,
  onClose,
  onOk,
  typeSpeed = 80,
  typewriter = true,
  maskStyle,
  messages,
  className,
  style,
  onClick,
  children,
}: ModalProps) {
  const environment = useEnvironment();
  const text = useScopedMessages('modal', messages);

  const [playKey, setPlayKey] = useState(0);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  const instanceId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const titleId = `animal-modal-${instanceId}-title`;
  const bodyId = `animal-modal-${instanceId}-body`;

  // 每次打开都重播打字机。
  useEffect(() => {
    if (open) setPlayKey((key) => key + 1);
  }, [open]);

  // 焦点进入 / 归还 + 滚动锁。SSR 时 useEffect 不执行，不会碰到 document。
  useEffect(() => {
    if (!open || typeof document === 'undefined') return;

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
    if (!open || typeof document === 'undefined') return;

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

  if (!open) return null;

  // SSR 没有 document，不能创建 portal；水合后客户端会正常挂载。
  if (typeof document === 'undefined') return null;

  const container = environment.container ?? document.body;

  const handleMaskClick = () => {
    if (maskClosable) onClose?.();
  };

  const handleContentClick = (event: MouseEvent<HTMLDivElement>) => {
    // 内部行为：阻止冒泡到遮罩，否则点弹窗内容会触发关闭。
    event.stopPropagation();
    onClick?.(event);
  };

  const defaultFooter = (
    <>
      <Button type="primary" onClick={onClose}>
        {text.cancel}
      </Button>
      <Button type="primary" onClick={onOk}>
        {text.confirm}
      </Button>
    </>
  );

  return createPortal(
    <Cursor>
      <div
        className="animal-modal__mask"
        data-part="mask"
        style={maskStyle}
        onClick={handleMaskClick}
      >
        <div
          ref={dialogRef}
          className={cx('animal-modal', variant === 'game' && 'animal-modal--game', className)}
          // 内部动态几何先写，使用方 style 后写，逐个属性覆盖（§6.7 第 2 条）。
          style={{ width, ...style }}
          data-part="root"
          data-state="open"
          role="dialog"
          aria-modal="true"
          aria-labelledby={title != null ? titleId : undefined}
          aria-describedby={bodyId}
          tabIndex={-1}
          onClick={handleContentClick}
        >
          {variant === 'game' && <ClipDef />}
          <div
            className={cx('animal-modal__body', variant === 'game' && 'animal-modal__body--game')}
            data-part="body"
          >
            {title != null && (
              <div className="animal-modal__header" data-part="header">
                <div id={titleId} className="animal-modal__title" data-part="title">
                  {title}
                </div>
              </div>
            )}
            <div id={bodyId} className="animal-modal__content" data-part="content">
              {typewriter ? (
                <Typewriter speed={typeSpeed} trigger={playKey}>
                  {children}
                </Typewriter>
              ) : (
                children
              )}
            </div>
            {footer !== null && (
              <div className="animal-modal__footer" data-part="footer">
                {footer === undefined ? defaultFooter : footer}
              </div>
            )}
          </div>
        </div>
      </div>
    </Cursor>,
    container,
  );
}

Modal.displayName = 'Modal';

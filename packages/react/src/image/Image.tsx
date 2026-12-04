'use client';

import type { DeepPartial, Messages } from '@animal-island/messages';
import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { createPortal } from 'react-dom';

import { cx } from '../internal/attrs.js';
import { useScopedMessages } from '../internal/environment.js';
import { bodyScrollLock } from '../internal/scroller.js';

export type ImageColor =
  | 'white'
  | 'default'
  | 'app-pink'
  | 'purple'
  | 'app-blue'
  | 'app-yellow'
  | 'app-orange'
  | 'app-teal'
  | 'app-green'
  | 'app-red'
  | 'lime-green'
  | 'yellow-green'
  | 'brown'
  | 'warm-peach-pink';

export type ImageVariant = 'default' | 'bordered' | 'stamp';

export interface ImageProps
  extends Omit<
    ComponentPropsWithoutRef<'img'>,
    'src' | 'alt' | 'width' | 'height' | 'onLoad' | 'onError'
  > {
  /** 图片地址 */
  src: string;
  /** 替代文本；留空表示装饰性图片 */
  alt?: string;
  /** 相框宽度 */
  width?: number | string;
  /** 相框高度 */
  height?: number | string;
  /** 底色；仅 bordered 相框与错误占位生效 */
  color?: ImageColor;
  /** 相框类型 */
  variant?: ImageVariant;
  /** stamp 相框右上角的发行年份 */
  stampYear?: string;
  /** 原生懒加载 */
  lazy?: boolean;
  /** 点击弹出大图预览 */
  preview?: boolean;
  /** 图片加载完成 */
  onLoad?: (event: React.SyntheticEvent<HTMLImageElement>) => void;
  /** 图片加载失败 */
  onError?: (event: React.SyntheticEvent<HTMLImageElement>) => void;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['image']>;
}

/**
 * Image —— L1（tools/contracts/contracts/image.ts）。
 *
 * 加载态与失败占位由 img 的 load / error 事件驱动；预览是一个 portal 浮层，
 * 打开时锁 body 滚动并把焦点放到关闭按钮，关闭后还给触发元素。
 */
export function Image({
  src,
  alt = '',
  width,
  height,
  color = 'white',
  variant = 'default',
  stampYear,
  lazy = false,
  preview = true,
  onLoad,
  onError,
  messages,
  className,
  style,
  ...rest
}: ImageProps) {
  const text = useScopedMessages('image', messages);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  // 只在 src 真正变化时重置；首次挂载的 effect 可能晚于 img 的 load 事件，
  // 无条件重置会把刚拿到的 loaded 清掉。
  const previousSrc = useRef(src);
  useEffect(() => {
    if (previousSrc.current === src) return;
    previousSrc.current = src;
    setFailed(false);
    setLoaded(false);
  }, [src]);

  useEffect(() => {
    if (!open) return undefined;
    closeRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      } else if (event.key === 'Tab') {
        event.preventDefault();
        closeRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    bodyScrollLock.lock();
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      bodyScrollLock.unlock();
    };
  }, [open]);

  useEffect(() => {
    if (open) return;
    lastFocusedRef.current?.focus();
    lastFocusedRef.current = null;
  }, [open]);

  const openPreview = () => {
    lastFocusedRef.current = document.activeElement as HTMLElement | null;
    setOpen(true);
  };

  const frameStyle = { width, height, ...style };

  if (failed) {
    return (
      <span
        data-part="root"
        data-error=""
        role="img"
        aria-label={alt || text.errorText}
        className={cx(
          'animal-image',
          variant === 'bordered' && color !== 'white' ? `animal-image--${color}` : undefined,
          className,
        )}
        style={frameStyle}
      >
        <svg
          data-part="errorIcon"
          className="animal-image__error-icon"
          viewBox="0 0 24 24"
          width="32"
          height="32"
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"
          />
        </svg>
        <span data-part="errorText" className="animal-image__error-text">
          {text.errorText}
        </span>
      </span>
    );
  }

  const frameClass = cx(
    'animal-image',
    `animal-image--${variant}`,
    variant === 'bordered' && color !== 'white' ? `animal-image--${color}` : undefined,
    className,
  );

  const image = (
    <img
      {...rest}
      data-part="img"
      className="animal-image__img"
      src={src}
      alt={alt}
      loading={lazy ? 'lazy' : undefined}
      onLoad={(event) => {
        setLoaded(true);
        onLoad?.(event);
      }}
      onError={(event) => {
        setFailed(true);
        setLoaded(true);
        onError?.(event);
      }}
    />
  );

  const stamp =
    variant === 'stamp' && stampYear ? (
      <span data-part="stampYear" className="animal-image__stamp-year">
        {stampYear}
      </span>
    ) : null;

  if (!preview) {
    return (
      <span
        data-part="root"
        data-loaded={loaded ? '' : undefined}
        className={frameClass}
        style={frameStyle}
      >
        {image}
        {stamp}
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        data-part="root"
        data-previewable=""
        data-loaded={loaded ? '' : undefined}
        className={frameClass}
        style={frameStyle}
        onClick={openPreview}
      >
        {image}
        {stamp}
      </button>

      {typeof document === 'undefined'
        ? null
        : createPortal(
            open ? (
              <div
                data-part="mask"
                data-open=""
                className="animal-image__mask"
                onClick={() => setOpen(false)}
              >
                <div
                  data-part="dialog"
                  className="animal-image__dialog"
                  role="dialog"
                  aria-modal="true"
                  aria-label={
                    alt
                      ? text.previewAriaAlt.replace('{alt}', alt)
                      : text.previewAria
                  }
                  onClick={(event) => event.stopPropagation()}
                >
                  <button
                    type="button"
                    ref={closeRef}
                    data-part="close"
                    className="animal-image__close"
                    aria-label={text.closeAria}
                    onClick={() => setOpen(false)}
                  >
                    <span data-part="closeMark" className="animal-image__close-mark" />
                  </button>
                  <img
                    data-part="previewImg"
                    className="animal-image__preview-img"
                    src={src}
                    alt={alt}
                  />
                </div>
              </div>
            ) : null,
            document.body,
          )}
    </>
  );
}

Image.displayName = 'Image';

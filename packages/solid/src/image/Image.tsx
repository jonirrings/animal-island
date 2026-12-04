import type { DeepPartial, Messages } from '@animal-island/messages';
import { Portal } from '@solidjs/web';
import { Show, createEffect, createSignal, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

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
    JSX.ImgHTMLAttributes<HTMLImageElement>,
    'src' | 'alt' | 'width' | 'height' | 'onLoad' | 'onError' | 'class' | 'children'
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
  onLoad?: (event: Event) => void;
  /** 图片加载失败 */
  onError?: (event: Event) => void;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['image']>;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/** Image —— L1（tools/contracts/contracts/image.ts）。 */
export function Image(props: ImageProps): JSX.Element {
  const rest = omit(
    props,
    'src',
    'alt',
    'width',
    'height',
    'color',
    'variant',
    'stampYear',
    'lazy',
    'preview',
    'onLoad',
    'onError',
    'messages',
    'class',
  );
  const text = useScopedMessages('image', () => props.messages);

  const [failed, setFailed] = createSignal(false);
  const [loaded, setLoaded] = createSignal(false);
  const [open, setOpen] = createSignal(false);
  let closeRef: HTMLButtonElement | undefined;
  let lastFocused: HTMLElement | null = null;

  // src 变化时重置加载状态。
  createEffect(
    () => props.src,
    () => {
      setFailed(false);
      setLoaded(false);
    },
  );

  // 预览打开：锁滚动、把焦点放到关闭按钮；关闭时解锁并归还焦点。
  createEffect(
    () => open(),
    (isOpen) => {
      if (!isOpen) {
        lastFocused?.focus();
        lastFocused = null;
        return undefined;
      }

      closeRef?.focus();
      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          setOpen(false);
        } else if (event.key === 'Tab') {
          event.preventDefault();
          closeRef?.focus();
        }
      };
      document.addEventListener('keydown', handleKeyDown);
      bodyScrollLock.lock();
      return () => {
        document.removeEventListener('keydown', handleKeyDown);
        bodyScrollLock.unlock();
      };
    },
  );

  const openPreview = () => {
    lastFocused = document.activeElement as HTMLElement | null;
    setOpen(true);
  };

  const frameStyle = (): JSX.CSSProperties => {
    const base: JSX.CSSProperties = {
      width: props.width === undefined ? undefined : String(props.width),
      height: props.height === undefined ? undefined : String(props.height),
    };
    return typeof props.style === 'object' && props.style !== null
      ? { ...base, ...props.style }
      : base;
  };

  const frameClass = (): string =>
    [
      'animal-image',
      `animal-image--${props.variant ?? 'default'}`,
      props.variant === 'bordered' && (props.color ?? 'white') !== 'white'
        ? `animal-image--${props.color}`
        : undefined,
      props.class,
    ]
      .filter(Boolean)
      .join(' ');

  const errorClass = (): string =>
    [
      'animal-image',
      props.variant === 'bordered' && (props.color ?? 'white') !== 'white'
        ? `animal-image--${props.color}`
        : undefined,
      props.class,
    ]
      .filter(Boolean)
      .join(' ');

  const image = () => (
    <img
      {...rest}
      data-part="img"
      class="animal-image__img"
      src={props.src}
      alt={props.alt ?? ''}
      loading={props.lazy ? 'lazy' : undefined}
      onLoad={(event) => {
        setLoaded(true);
        props.onLoad?.(event);
      }}
      onError={(event) => {
        setFailed(true);
        setLoaded(true);
        props.onError?.(event);
      }}
    />
  );

  const stamp = () => (
    <Show when={(props.variant ?? 'default') === 'stamp' && props.stampYear}>
      <span data-part="stampYear" class="animal-image__stamp-year">
        {props.stampYear}
      </span>
    </Show>
  );

  return (
    <>
      <Show
        when={!failed()}
        fallback={
          <span
            data-part="root"
            data-error=""
            role="img"
            aria-label={props.alt || text().errorText}
            class={errorClass()}
            style={frameStyle()}
          >
            <svg
              data-part="errorIcon"
              class="animal-image__error-icon"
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
            <span data-part="errorText" class="animal-image__error-text">
              {text().errorText}
            </span>
          </span>
        }
      >
        <Show
          when={props.preview ?? true}
          fallback={
            <span
              data-part="root"
              data-loaded={loaded() ? '' : undefined}
              class={frameClass()}
              style={frameStyle()}
            >
              {image()}
              {stamp()}
            </span>
          }
        >
          <button
            type="button"
            data-part="root"
            data-previewable=""
            data-loaded={loaded() ? '' : undefined}
            class={frameClass()}
            style={frameStyle()}
            onClick={openPreview}
          >
            {image()}
            {stamp()}
          </button>
        </Show>
      </Show>

      {typeof document === 'undefined' ? null : (
        <Portal mount={document.body}>
          <Show when={open()}>
            <div
              data-part="mask"
              data-open=""
              class="animal-image__mask"
              onClick={() => setOpen(false)}
            >
              <div
                data-part="dialog"
                class="animal-image__dialog"
                role="dialog"
                aria-modal="true"
                aria-label={
                  props.alt
                    ? text().previewAriaAlt.replace('{alt}', props.alt)
                    : text().previewAria
                }
                onClick={(event) => event.stopPropagation()}
              >
                <button
                  ref={closeRef}
                  type="button"
                  data-part="close"
                  class="animal-image__close"
                  aria-label={text().closeAria}
                  onClick={() => setOpen(false)}
                >
                  <span data-part="closeMark" class="animal-image__close-mark" />
                </button>
                <img
                  data-part="previewImg"
                  class="animal-image__preview-img"
                  src={props.src}
                  alt={props.alt ?? ''}
                />
              </div>
            </div>
          </Show>
        </Portal>
      )}
    </>
  );
}

import { focusInto, trapTabKey } from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import { Show, createEffect, createMemo, createUniqueId } from 'solid-js';
import { Portal } from '@solidjs/web';
import type { JSX } from '@solidjs/web';

import { Button } from '../button/index.js';
import { Cursor } from '../cursor/index.js';
import { useEnvironment, useScopedMessages } from '../internal/environment.js';
import { bodyScrollLock } from '../internal/scroller.js';
import { Typewriter } from '../typewriter/index.js';

export type ModalVariant = 'default' | 'game';

export interface ModalProps {
  /** 是否可见 */
  open: boolean;
  /** 默认 game；游戏化外形用 clip-path 绘制 */
  variant?: ModalVariant;
  title?: JSX.Element;
  width?: number | string;
  /** 点击遮罩关闭 */
  maskClosable?: boolean;
  /**
   * 底部区域三态（§4.4）：
   * 不传 = 渲染默认取消/确定；`null` = 不渲染；node = 自定义
   */
  footer?: JSX.Element | null;
  onClose?: () => void;
  onOk?: () => void;
  /** 打字机每字间隔 (ms) */
  typeSpeed?: number;
  typewriter?: boolean;
  maskStyle?: JSX.CSSProperties;
  /** 覆盖内置文案（优先级高于 LocaleProvider） */
  messages?: DeepPartial<Messages['modal']>;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
  style?: JSX.CSSProperties;
  onClick?: (event: MouseEvent) => void;
  children?: JSX.Element;
}

// game 变体用的异形外框。与旧版保持一致的内联 SVG clip-path。
// 类名 animal-modal__svg-defs 由样式包命中（见 packages/styles/components/modal.less）。
function ClipDef(): JSX.Element {
  return (
    <svg class="animal-modal__svg-defs" aria-hidden="true">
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
 *
 * SSR：document 未定义时不渲染（Portal 在服务端不产出内容），水合后客户端正常挂载。
 */
export function Modal(props: ModalProps): JSX.Element {
  const environment = useEnvironment();
  const text = useScopedMessages('modal', () => props.messages);

  const rawId = createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '');
  const instanceId = rawId || 'id';
  const titleId = `animal-modal-${instanceId}-title`;
  const bodyId = `animal-modal-${instanceId}-body`;

  let dialog: HTMLDivElement | undefined;

  const variant = createMemo(() => props.variant ?? 'game');

  const classes = createMemo(() =>
    [
      'animal-modal',
      variant() === 'game' ? 'animal-modal--game' : '',
      props.class ?? '',
    ]
      .filter(Boolean)
      .join(' '),
  );

  const dialogStyle = createMemo<JSX.CSSProperties>(() => {
    const width = props.width ?? 520;
    return {
      width: typeof width === 'number' ? `${width}px` : width,
      ...props.style,
    };
  });

  // 焦点进入 / 归还 + 滚动锁。createEffect 的 apply 阶段可写 signal / DOM。
  createEffect(
    () => props.open,
    (open) => {
      if (!open || typeof document === 'undefined') return;

      const previouslyFocused = document.activeElement as HTMLElement | null;
      bodyScrollLock.lock();

      const timer = window.setTimeout(() => focusInto(dialog ?? null), 0);

      return () => {
        window.clearTimeout(timer);
        bodyScrollLock.unlock();
        previouslyFocused?.focus?.();
      };
    },
  );

  // Esc 关闭 + Tab 焦点陷阱。
  createEffect(
    () => props.open,
    (open) => {
      if (!open || typeof document === 'undefined') return;

      const handler = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          props.onClose?.();
          return;
        }
        trapTabKey(event, { getRoot: () => dialog ?? null });
      };

      document.addEventListener('keydown', handler);
      return () => document.removeEventListener('keydown', handler);
    },
  );

  const handleMaskClick = () => {
    if (props.maskClosable ?? true) props.onClose?.();
  };

  const handleContentClick = (event: MouseEvent) => {
    // 内部行为：阻止冒泡到遮罩，否则点弹窗内容会触发关闭。
    event.stopPropagation();
    props.onClick?.(event);
  };

  return (
    <Show when={props.open && typeof document !== 'undefined'}>
      <Portal mount={environment.container ?? document.body}>
        <Cursor>
          <div
            class="animal-modal__mask"
            data-part="mask"
            style={props.maskStyle}
            onClick={handleMaskClick}
          >
            <div
              ref={(element) => {
                dialog = element;
              }}
              class={classes()}
              // 内部动态几何先写，使用方 style 后写，逐个属性覆盖（§6.7 第 2 条）。
              style={dialogStyle()}
              data-part="root"
              data-state="open"
              role="dialog"
              aria-modal="true"
              aria-labelledby={props.title != null ? titleId : undefined}
              aria-describedby={bodyId}
              tabindex={-1}
              onClick={handleContentClick}
            >
              {variant() === 'game' ? <ClipDef /> : null}
              <div
                class={
                  variant() === 'game'
                    ? 'animal-modal__body animal-modal__body--game'
                    : 'animal-modal__body'
                }
                data-part="body"
              >
                {props.title != null ? (
                  <div class="animal-modal__header" data-part="header">
                    <div id={titleId} class="animal-modal__title" data-part="title">
                      {props.title}
                    </div>
                  </div>
                ) : null}
                <div id={bodyId} class="animal-modal__content" data-part="content">
                  {props.typewriter === false ? (
                    props.children
                  ) : (
                    <Typewriter speed={props.typeSpeed ?? 80}>{props.children}</Typewriter>
                  )}
                </div>
                {props.footer === null ? null : (
                  <div class="animal-modal__footer" data-part="footer">
                    {props.footer === undefined ? (
                      <>
                        <Button type="primary" onClick={() => props.onClose?.()}>
                          {text().cancel}
                        </Button>
                        <Button type="primary" onClick={() => props.onOk?.()}>
                          {text().confirm}
                        </Button>
                      </>
                    ) : (
                      props.footer
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </Cursor>
      </Portal>
    </Show>
  );
}

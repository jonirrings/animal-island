import { focusInto, pushBackground, trapTabKey } from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import {
  createEffect,
  createRenderEffect,
  createSignal,
  createUniqueId,
  omit,
  onSettled,
  Show,
} from 'solid-js';
import { Portal } from '@solidjs/web';
import type { JSX } from '@solidjs/web';

import { Cursor } from '../cursor/index.js';
import { useEnvironment, useScopedMessages } from '../internal/environment.js';
import { bodyScrollLock } from '../internal/scroller.js';

export type DrawerPlacement = 'left' | 'right' | 'top' | 'bottom';

export interface DrawerProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'children' | 'title'> {
  /** 是否可见 */
  open: boolean;
  /** 标题；提供时作为 aria-labelledby 的目标，并显示关闭按钮 */
  title?: JSX.Element;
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
  footer?: JSX.Element | null;
  /** 请求关闭（遮罩 / Esc / 关闭按钮） */
  onClose?: () => void;
  /** 遮罩层内联样式 */
  maskStyle?: JSX.CSSProperties;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['drawer']>;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
  style?: JSX.CSSProperties;
  children?: JSX.Element;
}

/**
 * Drawer —— L2（tools/contracts/contracts/drawer.ts）。
 *
 * 面板始终留在 DOM 里：关闭态由 placement 的 translate 定义，打开时覆盖为 none，
 * 退场动画因此能反向播放。关闭态用 aria-hidden + inert 排除。
 *
 * Portal 延迟到挂载后渲染：服务端没有 document，首帧返回空，避免水合不一致。
 */
export function Drawer(props: DrawerProps): JSX.Element {
  const rest = omit(
    props,
    'open',
    'title',
    'placement',
    'width',
    'height',
    'maskClosable',
    'pushBackground',
    'footer',
    'onClose',
    'maskStyle',
    'messages',
    'class',
    'children',
  );

  const environment = useEnvironment();
  const text = useScopedMessages('drawer', props.messages as DeepPartial<Messages['drawer']> | undefined);

  const [mounted, setMounted] = createSignal(false);
  onSettled(() => {
    setMounted(true);
  });

  const instanceId = createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '');
  const titleId = `animal-drawer-${instanceId}-title`;

  let dialog: HTMLDivElement | undefined;
  let previouslyFocused: HTMLElement | null = null;

  // Solid 2 的 createEffect 是 (compute, effect) 两参形式：依赖从 compute 取值，
  // 副作用由 effect 执行，清理函数从 effect 返回。
  createEffect(
    () => props.open,
    (open) => {
      if (!open) return undefined;

      previouslyFocused = (document.activeElement as HTMLElement | null) ?? null;
      bodyScrollLock.lock();
      const timer = window.setTimeout(() => focusInto(dialog ?? null), 0);

      const handler = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          props.onClose?.();
          return;
        }
        trapTabKey(event, { getRoot: () => dialog ?? null });
      };
      document.addEventListener('keydown', handler);

      const releasePush =
        props.pushBackground === false
          ? null
          : pushBackground({
              isIgnored: (element) => element.hasAttribute('data-animal-drawer-portal'),
            });

      return () => {
        window.clearTimeout(timer);
        document.removeEventListener('keydown', handler);
        releasePush?.();
        bodyScrollLock.unlock();
        previouslyFocused?.focus?.();
        previouslyFocused = null;
      };
    },
  );

  const placement = () => props.placement ?? 'right';
  const open = () => props.open;
  const state = () => (open() ? 'open' : 'closed');

  const panelClass = () =>
    ['animal-drawer', `animal-drawer--${placement()}`, props.class].filter(Boolean).join(' ');

  /**
   * 换方向时跳过一帧的过渡。
   *
   * 关闭态的位置由 placement 的 translate 决定（left 是 -100%，right 是 +100%）。
   * placement 一变，两者之差会被 transform 的 transition 动画化，而新定位
   * （right: 0）配合旧的 -100% 会把面板摆到屏幕中间，看起来就是「从左飞到右」。
   * 跳变本该是瞬时的（面板在屏幕外），所以那一帧禁掉过渡并把面板直接放到新
   * 方向的场外；下一帧撤掉后过渡恢复，就从正确的一侧滑进来。
   *
   * 这里直接写 DOM 而不是走 signal：createRenderEffect 内 setSignal 的写入会被
   * 批处理推迟到本次计算之后，赶不上这一帧的样式结算（实测仍会画出一帧错误位置）。
   * 直接赋值 el.style 是同步的，能在渲染阶段结算前落地。
   */
  function offscreenFor(direction: string): string {
    switch (direction) {
      case 'right':
        return 'translateX(100%)';
      case 'left':
        return 'translateX(-100%)';
      case 'top':
        return 'translateY(-100%)';
      default:
        return 'translateY(100%)';
    }
  }

  let lastPlacement: string | undefined;

  createRenderEffect(
    () => placement(),
    (next) => {
      // compute 首次运行会拿到初始值，此时没有「上一个方向」，跳过。
      if (lastPlacement === undefined) {
        lastPlacement = next;
        return undefined;
      }
      if (next === lastPlacement) return undefined;
      lastPlacement = next;

      const element = dialog;
      if (!element) return undefined;
      element.style.transition = 'none';
      element.style.transform = offscreenFor(next);
      const frame = requestAnimationFrame(() => {
        element.style.transition = '';
        element.style.transform = '';
      });
      return () => cancelAnimationFrame(frame);
    },
  );

  const panelStyle = (): JSX.CSSProperties => {
    const size =
      placement() === 'left' || placement() === 'right'
        ? { width: typeof props.width === 'number' ? `${props.width}px` : (props.width ?? '378px') }
        : {
            height:
              typeof props.height === 'number' ? `${props.height}px` : (props.height ?? '300px'),
          };
    return { ...size, ...props.style };
  };

  const handleMaskClick = () => {
    if (props.maskClosable !== false) props.onClose?.();
  };

  return (
    <Show when={mounted()}>
      <Portal mount={environment.container ?? document.body}>
        <div data-animal-drawer-portal>
          <Cursor>
            <div
              data-part="mask"
              class="animal-drawer__mask"
              data-state={state()}
              style={props.maskStyle}
              aria-hidden={open() ? 'false' : 'true'}
              inert={open() ? undefined : true}
              onClick={handleMaskClick}
            >
              <div
                {...rest}
                ref={(element) => {
                  dialog = element;
                }}
                data-part="root"
                class={panelClass()}
                data-state={state()}
                style={panelStyle()}
                role="dialog"
                aria-modal="true"
                aria-labelledby={props.title != null ? titleId : undefined}
                aria-hidden={open() ? 'false' : 'true'}
                inert={open() ? undefined : true}
                tabindex={-1}
                onClick={(event) => event.stopPropagation()}
              >
                {props.title != null ? (
                  <div data-part="header" class="animal-drawer__header">
                    <div data-part="title" class="animal-drawer__title" id={titleId}>
                      {props.title}
                    </div>
                    <button
                      type="button"
                      data-part="close"
                      class="animal-drawer__close"
                      aria-label={text().closeAria}
                      onClick={() => props.onClose?.()}
                    >
                      ×
                    </button>
                  </div>
                ) : null}
                <div data-part="body" class="animal-drawer__body">
                  {props.children}
                </div>
                {props.footer != null ? (
                  <div data-part="footer" class="animal-drawer__footer">
                    {props.footer}
                  </div>
                ) : null}
              </div>
            </div>
          </Cursor>
        </div>
      </Portal>
    </Show>
  );
}

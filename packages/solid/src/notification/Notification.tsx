import {
  NOTIFICATION_ICONS,
  NOTIFICATION_POSITIONS,
  createNotificationStore,
  notificationPositionClass,
  type NotificationConfig,
  type NotificationItem,
  type NotificationType,
} from '@animal-island/core';
import { For, Show, createSignal, onCleanup, runWithOwner } from 'solid-js';
import { render } from '@solidjs/web';
import type { JSX } from '@solidjs/web';

import { useScopedMessages } from '../internal/environment.js';

export type NotificationNode = JSX.Element;
export type NotificationConfigValue = NotificationConfig<JSX.Element>;

/**
 * Notification —— L2（tools/contracts/contracts/notification.ts）。
 *
 * 队列与计时在 core；这里只做两件事：订阅 store 渲染，以及首次 open 时把宿主挂到 body。
 * store 建在模块级，因此同一包内的所有命令式调用共享一个队列。
 */
const store = createNotificationStore<JSX.Element>({ onOpen: ensureMounted });

let disposeHost: (() => void) | null = null;
let hostElement: HTMLDivElement | null = null;
let mountPending = false;

/**
 * 幂等：已经有了就直接返回。SSR 阶段没有 document，什么都不做。
 *
 * 挂载推迟到微任务，且用 `runWithOwner(null)` 脱离调用方作用域。
 * 若在 onSettled / effect 里首次 open（挂载时弹一条提示是很常见的写法），
 * 同步 render 会先后触发 Solid 2 的 `PRIMITIVE_IN_FORBIDDEN_SCOPE`
 * 与 `flush() is not reentrant`，两条都会停掉整棵响应式系统。
 */
function ensureMounted(): void {
  if (disposeHost || mountPending || typeof document === 'undefined') return;

  mountPending = true;
  const element = document.createElement('div');
  element.setAttribute('data-animal-notification-host', '');
  element.className = 'animal-notification-host';
  document.body.appendChild(element);
  hostElement = element;

  queueMicrotask(() => {
    mountPending = false;
    // 期间被 resetNotificationHost 移除时不再挂载。
    if (!element.isConnected) return;
    disposeHost = runWithOwner(null, () => render(() => <NotificationHost />, element));
  });
}

/** 测试用：卸载宿主并清空队列，让下个用例从零开始。 */
export function resetNotificationHost(): void {
  store.reset();
  disposeHost?.();
  disposeHost = null;
  hostElement?.remove();
  hostElement = null;
}

/** 默认图标：形状数据来自 core，这里只负责渲染成 SVG。 */
function NotificationIcon(props: { type: NotificationType }): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true">
      <For each={NOTIFICATION_ICONS[props.type]}>
        {(shape) =>
          shape.kind === 'circle' ? (
            <circle cx={shape.cx} cy={shape.cy} r={shape.r} fill={shape.fill} />
          ) : (
            <path
              d={shape.d}
              fill={shape.fill}
              stroke={shape.stroke}
              stroke-width={shape.strokeWidth}
              stroke-linecap={shape.strokeLinecap}
              stroke-linejoin={shape.strokeLinejoin}
            />
          )
        }
      </For>
    </svg>
  );
}

function NotificationCard(props: {
  item: NotificationItem<JSX.Element>;
  closeAria: string;
}): JSX.Element {
  const clickable = () => Boolean(props.item.onClick);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (!clickable()) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    props.item.onClick?.();
  };

  return (
    <div
      data-part="root"
      class={[
        'animal-notification',
        `animal-notification--${props.item.type}`,
        `animal-notification--${props.item.placement}`,
        props.item.className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={props.item.style as JSX.CSSProperties | undefined}
      data-leaving={props.item.leaving ? '' : undefined}
      data-clickable={clickable() ? '' : undefined}
      role={clickable() ? 'button' : props.item.type === 'error' ? 'alert' : 'status'}
      aria-live={props.item.type === 'error' ? 'assertive' : 'polite'}
      aria-atomic="true"
      tabindex={clickable() ? 0 : undefined}
      onClick={() => props.item.onClick?.()}
      onKeyDown={handleKeyDown}
    >
      <div data-part="icon" class="animal-notification__icon" aria-hidden="true">
        <Show when={props.item.icon != null} fallback={<NotificationIcon type={props.item.type} />}>
          {props.item.icon}
        </Show>
      </div>

      <div data-part="body" class="animal-notification__body">
        <div data-part="title" class="animal-notification__title">
          {props.item.message}
        </div>
        <Show when={props.item.description != null}>
          <div data-part="description" class="animal-notification__description">
            {props.item.description}
          </div>
        </Show>
      </div>

      <Show when={props.item.btn != null}>
        <div data-part="actions" class="animal-notification__actions">
          {props.item.btn}
        </div>
      </Show>

      <button
        type="button"
        data-part="close"
        class="animal-notification__close"
        aria-label={props.closeAria}
        onClick={(event) => {
          event.stopPropagation();
          store.dismiss(props.item.key);
        }}
      >
        <Show when={props.item.closeIcon != null} fallback={<span aria-hidden="true">×</span>}>
          {props.item.closeIcon}
        </Show>
      </button>
    </div>
  );
}

/**
 * 容器组件。
 *
 * 默认由命令式 API 自动挂到 body；需要自己控制挂载点时可以直接渲染它。
 */
export function NotificationHost(): JSX.Element {
  const [items, setItems] = createSignal<readonly NotificationItem<JSX.Element>[]>(
    store.getItems(),
  );
  const stop = store.subscribe(() => setItems(store.getItems()));
  onCleanup(stop);

  const text = useScopedMessages('notification', undefined);

  return (
    <For each={NOTIFICATION_POSITIONS}>
      {(position) => {
        const group = () => items().filter((item) => item.position === position);
        return (
          <Show when={group().length > 0}>
            <div
              data-part="container"
              class={`animal-notification__container animal-notification__container--${notificationPositionClass(position)}`}
            >
              <For each={group()}>
                {(item) => <NotificationCard item={item} closeAria={text().closeAria} />}
              </For>
            </div>
          </Show>
        );
      }}
    </For>
  );
}

export interface NotificationApi {
  (config: NotificationConfigValue | string): void;
  open: (config: NotificationConfigValue | string) => void;
  success: (config: NotificationConfigValue | string) => void;
  info: (config: NotificationConfigValue | string) => void;
  warning: (config: NotificationConfigValue | string) => void;
  error: (config: NotificationConfigValue | string) => void;
  destroy: (key?: string) => void;
}

const api = ((config: NotificationConfigValue | string) => {
  store.open(config, 'info');
}) as NotificationApi;

api.open = (config) => store.open(config, 'info');
api.success = (config) => store.open(config, 'success');
api.info = (config) => store.open(config, 'info');
api.warning = (config) => store.open(config, 'warning');
api.error = (config) => store.open(config, 'error');
api.destroy = (key) => store.destroy(key);

/** 命令式通知，静态方法（与上游同名同形）。 */
export const Notification = api;

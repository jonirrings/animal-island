'use client';

import {
  NOTIFICATION_ICONS,
  NOTIFICATION_POSITIONS,
  createNotificationStore,
  notificationPositionClass,
  type NotificationConfig,
  type NotificationItem,
  type NotificationType,
} from '@animal-island/core';
import {
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { cx } from '../internal/attrs.js';
import { useScopedMessages } from '../internal/environment.js';

export type NotificationNode = ReactNode;
export type NotificationConfigValue = NotificationConfig<ReactNode>;

/** 单个位置一次渲染的条数没有必要限制；空数组常量用于服务端快照。 */
const EMPTY: readonly NotificationItem<ReactNode>[] = [];

/**
 * Notification —— L2（tools/contracts/contracts/notification.ts）。
 *
 * 队列与计时在 core；这里只做两件事：订阅 store 渲染，以及首次 open 时把宿主挂到 body。
 * 命令式 API 必须在组件树之外渲染，因此 store 建在模块级 —— 同一包内的所有调用共享一个队列。
 */
const store = createNotificationStore<ReactNode>({ onOpen: ensureMounted });

let hostElement: HTMLDivElement | null = null;
let hostRoot: Root | null = null;

/** 幂等：已经有了就直接返回。SSR 阶段没有 document，什么都不做。 */
function ensureMounted(): void {
  if (hostRoot || typeof document === 'undefined') return;

  const element = document.createElement('div');
  element.setAttribute('data-animal-notification-host', '');
  element.className = 'animal-notification-host';
  document.body.appendChild(element);

  hostElement = element;
  hostRoot = createRoot(element);
  hostRoot.render(<NotificationHost />);
}

/** 测试用：卸载宿主并清空队列，让下个用例从零开始。 */
export function resetNotificationHost(): void {
  store.reset();
  if (hostRoot) {
    hostRoot.unmount();
    hostRoot = null;
  }
  hostElement?.remove();
  hostElement = null;
}

/** 默认图标：形状数据来自 core，这里只负责渲染成 SVG。 */
function NotificationIcon({ type }: { type: NotificationType }) {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true">
      {NOTIFICATION_ICONS[type].map((shape, index) =>
        shape.kind === 'circle' ? (
          <circle
            key={index}
            cx={shape.cx}
            cy={shape.cy}
            r={shape.r}
            fill={shape.fill}
          />
        ) : (
          <path
            key={index}
            d={shape.d}
            fill={shape.fill}
            stroke={shape.stroke}
            strokeWidth={shape.strokeWidth}
            strokeLinecap={shape.strokeLinecap}
            strokeLinejoin={shape.strokeLinejoin}
          />
        ),
      )}
    </svg>
  );
}

function NotificationCard({
  item,
  onDismiss,
  closeAria,
}: {
  item: NotificationItem<ReactNode>;
  onDismiss: (key: string) => void;
  closeAria: string;
}) {
  const clickable = Boolean(item.onClick);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!clickable) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    item.onClick?.();
  };

  return (
    <div
      data-part="root"
      className={cx(
        'animal-notification',
        `animal-notification--${item.type}`,
        `animal-notification--${item.placement}`,
        item.className,
      )}
      style={item.style as CSSProperties | undefined}
      {...(item.leaving ? { 'data-leaving': '' } : {})}
      {...(clickable ? { 'data-clickable': '' } : {})}
      role={clickable ? 'button' : item.type === 'error' ? 'alert' : 'status'}
      aria-live={item.type === 'error' ? 'assertive' : 'polite'}
      aria-atomic="true"
      tabIndex={clickable ? 0 : undefined}
      onClick={() => item.onClick?.()}
      onKeyDown={handleKeyDown}
    >
      <div data-part="icon" className="animal-notification__icon" aria-hidden="true">
        {item.icon ?? <NotificationIcon type={item.type} />}
      </div>

      <div data-part="body" className="animal-notification__body">
        <div data-part="title" className="animal-notification__title">
          {item.message}
        </div>
        {item.description !== undefined && item.description !== null && (
          <div data-part="description" className="animal-notification__description">
            {item.description}
          </div>
        )}
      </div>

      {item.btn !== undefined && item.btn !== null && (
        <div data-part="actions" className="animal-notification__actions">
          {item.btn}
        </div>
      )}

      <button
        type="button"
        data-part="close"
        className="animal-notification__close"
        aria-label={closeAria}
        onClick={(event) => {
          event.stopPropagation();
          onDismiss(item.key);
        }}
      >
        {item.closeIcon ?? <span aria-hidden="true">×</span>}
      </button>
    </div>
  );
}

/**
 * 容器组件。
 *
 * 默认由命令式 API 自动挂到 body；需要自己控制挂载点时可以直接渲染它。
 * 它读取的是模块级 store，因此同一包内的 `Notification.success()` 会出现在这里。
 */
export function NotificationHost() {
  const items = useSyncExternalStore(store.subscribe, store.getItems, () => EMPTY);
  const text = useScopedMessages('notification', undefined);

  return (
    <>
      {NOTIFICATION_POSITIONS.map((position) => {
        const group = items.filter((item) => item.position === position);
        if (group.length === 0) return null;

        return (
          <div
            key={position}
            data-part="container"
            className={cx(
              'animal-notification__container',
              `animal-notification__container--${notificationPositionClass(position)}`,
            )}
          >
            {group.map((item) => (
              <NotificationCard
                key={item.key}
                item={item}
                onDismiss={store.dismiss}
                closeAria={text.closeAria}
              />
            ))}
          </div>
        );
      })}
    </>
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

/**
 * 命令式通知，静态方法。
 *
 * - `Notification.open(config)` / `.success` / `.info` / `.warning` / `.error`
 * - `config` 可以是字符串（仅 message）或完整对象
 * - `Notification.destroy()` 关闭全部，`Notification.destroy(key)` 关闭指定 key
 * - 默认位置 top（顶部居中），默认时长 4.5 秒；`duration: 0` 不自动关闭
 * - 显式指定 `key` 后再次调用同 key 会更新现有通知而不是新增
 */
export const Notification = api;

NotificationHost.displayName = 'NotificationHost';

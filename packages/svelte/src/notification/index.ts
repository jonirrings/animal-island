import { mount, unmount } from 'svelte';

import NotificationHostComponent from './NotificationHost.svelte';
import { notificationStore, setNotificationMountHandler } from './store.js';
import type { NotificationConfigValue } from './types.js';

export type { NotificationConfigValue, NotificationNode } from './types.js';

/**
 * Notification —— L2（tools/contracts/contracts/notification.ts）。
 *
 * 队列与计时在 core；这里只做两件事：订阅 store 渲染，以及首次 open 时把宿主挂到 body。
 */
export const NotificationHost = NotificationHostComponent;

let hostInstance: Record<string, unknown> | null = null;
let hostElement: HTMLDivElement | null = null;

/** 幂等：已经有了就直接返回。SSR 阶段没有 document，什么都不做。 */
function ensureMounted(): void {
  if (hostInstance || typeof document === 'undefined') return;

  const element = document.createElement('div');
  element.setAttribute('data-animal-notification-host', '');
  element.className = 'animal-notification-host';
  document.body.appendChild(element);

  hostElement = element;
  hostInstance = mount(NotificationHostComponent, { target: element }) as Record<string, unknown>;
}

setNotificationMountHandler(ensureMounted);

/** 测试用：卸载宿主并清空队列，让下个用例从零开始。 */
export function resetNotificationHost(): void {
  notificationStore.reset();
  if (hostInstance) {
    unmount(hostInstance);
    hostInstance = null;
  }
  hostElement?.remove();
  hostElement = null;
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
  notificationStore.open(config, 'info');
}) as NotificationApi;

api.open = (config) => notificationStore.open(config, 'info');
api.success = (config) => notificationStore.open(config, 'success');
api.info = (config) => notificationStore.open(config, 'info');
api.warning = (config) => notificationStore.open(config, 'warning');
api.error = (config) => notificationStore.open(config, 'error');
api.destroy = (key) => notificationStore.destroy(key);

/** 命令式通知，静态方法（与上游同名同形）。 */
export const Notification = api;

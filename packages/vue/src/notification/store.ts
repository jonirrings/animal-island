import { createNotificationStore } from '@animal-island/core';
import type { VNodeChild } from 'vue';

/**
 * 模块级通知队列。
 *
 * 单独成文件是为了避开循环依赖：`index.ts` 里的挂载助手要 import Host 组件，
 * 而 Host 需要从这里拿 store。放在这里以后，依赖方向是 index → store、index → Host，
 * 没有回头路。
 */

let mountHandler: (() => void) | null = null;

/** 由 `index.ts` 在模块初始化时注册；`onOpen` 此时才拿得到宿主挂载逻辑。 */
export function setNotificationMountHandler(handler: () => void): void {
  mountHandler = handler;
}

export const notificationStore = createNotificationStore<VNodeChild>({
  onOpen: () => mountHandler?.(),
});

'use client';

import { createScrollLock } from '@animal-island/core';

/**
 * 页面滚动锁的模块级单例。
 *
 * core 里的 createScrollLock 是工厂，因为 core 不持有全局状态；
 * 多个 Modal / Drawer 同时打开时必须共享同一个计数器，所以单例放在框架包内。
 * body 到这里才解析，core 本身仍然不碰 document。
 */
export const bodyScrollLock = createScrollLock(() =>
  typeof document === 'undefined' ? null : document.body,
);

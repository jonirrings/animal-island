import type { NotificationConfig } from '@animal-island/core';
import type { Snippet } from 'svelte';

/** Svelte 里 node 类字段是 snippet 或纯文本。 */
export type NotificationNode = Snippet | string | number;

export type NotificationConfigValue = NotificationConfig<NotificationNode>;

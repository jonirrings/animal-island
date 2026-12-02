import {
  mergeMessages,
  zhCN,
  type DeepPartial,
  type Messages,
} from '@animal-island/messages';
import { getContext } from 'svelte';

import {
  ENVIRONMENT_CONTEXT_KEY,
  LOCALE_CONTEXT_KEY,
  type Environment,
  type Locale,
} from './context.js';

export type { Environment, Locale } from './context.js';
export { provideEnvironment, provideLocale } from './context.js';

/**
 * Svelte 版的 LocaleProvider / EnvironmentProvider。
 *
 * 与 React 版同名同义，只是 Svelte 的 children 是 Snippet；内部用 context API
 * 下发 locale 与 messages，而不是通过 props 逐层传递。
 */
export { default as LocaleProvider } from './LocaleProvider.svelte';
export { default as EnvironmentProvider } from './EnvironmentProvider.svelte';

export function useEnvironment(): Environment {
  return getContext<Environment | undefined>(ENVIRONMENT_CONTEXT_KEY) ?? {};
}

export function useLocale(): Locale {
  return getContext<Locale | undefined>(LOCALE_CONTEXT_KEY) ?? {};
}

/**
 * 取某个组件的文案，按 prop → LocaleProvider → 内置默认值三层合并（§6.6）。
 * `LocaleProvider` 只做深合并，不内置任何翻译表。
 *
 * 单独抽出纯函数，供组件在 `$derived` 中按 props 变化重新求值；
 * `useLocale()` 本身必须在组件初始化期间调用一次，不能放进派生表达式。
 */
export function scopedMessages<K extends keyof Messages>(
  key: K,
  override: DeepPartial<Messages[K]> | undefined,
  locale: Locale,
): Messages[K] {
  const fromProvider = mergeMessages(
    zhCN[key],
    locale.messages?.[key] as DeepPartial<Messages[K]> | undefined,
  );
  return mergeMessages(fromProvider, override);
}

export function useScopedMessages<K extends keyof Messages>(
  key: K,
  override?: DeepPartial<Messages[K]>,
): Messages[K] {
  return scopedMessages(key, override, useLocale());
}

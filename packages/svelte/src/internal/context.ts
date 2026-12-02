import type { DeepPartial, Messages } from '@animal-island/messages';
import { setContext } from 'svelte';

/**
 * 环境注入（PORTING-PLAN §6.4）。
 *
 * 组件不直接读 document：浮层挂载点、ShadowRoot、减少动效都由上层注入。
 * 两个 Provider 都可缺省，缺省时 container = document.body。
 */
export interface Environment {
  getRootNode?: () => Document | ShadowRoot;
  container?: HTMLElement | null;
  reducedMotion?: boolean;
}

export interface Locale {
  locale?: string;
  dir?: 'ltr' | 'rtl';
  messages?: DeepPartial<Messages>;
  weekStartsOn?: 0 | 1;
}

/**
 * Context key 与写入函数放在独立模块里，避免 Provider 组件与 environment.ts
 * 互相 import 形成循环。键用 Symbol，不会与其他库的 context 冲突。
 */
export const ENVIRONMENT_CONTEXT_KEY = Symbol('animal-island.environment');
export const LOCALE_CONTEXT_KEY = Symbol('animal-island.locale');

/** 在组件初始化期间写入环境；等价于 React 的 <EnvironmentProvider value>。 */
export function provideEnvironment(value: Environment): Environment {
  setContext(ENVIRONMENT_CONTEXT_KEY, value);
  return value;
}

/** 在组件初始化期间写入 locale；等价于 React 的 <LocaleProvider value>。 */
export function provideLocale(value: Locale): Locale {
  setContext(LOCALE_CONTEXT_KEY, value);
  return value;
}

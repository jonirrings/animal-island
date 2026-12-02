'use client';

import { mergeMessages, zhCN, type DeepPartial, type Messages } from '@animal-island/messages';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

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

const EnvironmentContext = createContext<Environment>({});
const LocaleContext = createContext<Locale>({});

export function EnvironmentProvider({
  value,
  children,
}: {
  value: Environment;
  children?: ReactNode;
}) {
  return <EnvironmentContext.Provider value={value}>{children}</EnvironmentContext.Provider>;
}

export function LocaleProvider({ value, children }: { value: Locale; children?: ReactNode }) {
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useEnvironment(): Environment {
  return useContext(EnvironmentContext);
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

/**
 * 取某个组件的文案，按 prop → LocaleProvider → 内置默认值三层合并（§6.6）。
 * `LocaleProvider` 只做深合并，不内置任何翻译表。
 */
export function useScopedMessages<K extends keyof Messages>(
  key: K,
  override?: DeepPartial<Messages[K]>,
): Messages[K] {
  const { messages } = useLocale();

  return useMemo(() => {
    const fromProvider = mergeMessages(
      zhCN[key],
      messages?.[key] as DeepPartial<Messages[K]> | undefined,
    );
    return mergeMessages(fromProvider, override);
  }, [key, messages, override]);
}

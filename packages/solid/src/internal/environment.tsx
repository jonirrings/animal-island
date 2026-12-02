import { mergeMessages, zhCN, type DeepPartial, type Messages } from '@animal-island/messages';
import { createContext, createMemo, useContext, type Accessor } from 'solid-js';
import type { JSX } from '@solidjs/web';

/**
 * 环境注入（PORTING-PLAN §6.4）。
 *
 * 组件不直接读 document：浮层挂载点、ShadowRoot、减少动效都由上层注入。
 * 两个 Provider 都可缺省。Solid 2 的 Context 没有 `.Provider`，
 * Context 对象本身就是 Provider 组件；缺省值用 `null` 表达「未提供」。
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

const EnvironmentContext = createContext<Environment | null>(null);
const LocaleContext = createContext<Locale | null>(null);

const EMPTY_ENVIRONMENT: Environment = {};
const EMPTY_LOCALE: Locale = {};

export function EnvironmentProvider(props: {
  value: Environment;
  children?: JSX.Element;
}): JSX.Element {
  return <EnvironmentContext value={props.value}>{props.children}</EnvironmentContext>;
}

export function LocaleProvider(props: { value: Locale; children?: JSX.Element }): JSX.Element {
  return <LocaleContext value={props.value}>{props.children}</LocaleContext>;
}

export function useEnvironment(): Environment {
  return useContext(EnvironmentContext) ?? EMPTY_ENVIRONMENT;
}

export function useLocale(): Locale {
  return useContext(LocaleContext) ?? EMPTY_LOCALE;
}

/**
 * 组件 messages prop 的 Solid 形态：既接受普通对象，也接受 accessor。
 * accessor 让 `<Modal messages={...}>` 这类直接读 props 的写法保持响应性。
 */
export type ScopedMessagesOverride<K extends keyof Messages> =
  | DeepPartial<Messages[K]>
  | (() => DeepPartial<Messages[K]> | undefined)
  | undefined;

/**
 * 取某个组件的文案，按 prop → LocaleProvider → 内置默认值三层合并（§6.6）。
 * `LocaleProvider` 只做深合并，不内置任何翻译表。
 *
 * 与 React 版不同，这里返回 accessor：Solid 的组件函数只执行一次，
 * 文案必须留在响应式作用域里才能随 locale / messages 变化。
 */
export function useScopedMessages<K extends keyof Messages>(
  key: K,
  override?: ScopedMessagesOverride<K>,
): Accessor<Messages[K]> {
  const locale = useLocale();

  return createMemo(() => {
    const patch =
      typeof override === 'function'
        ? (override as () => DeepPartial<Messages[K]> | undefined)()
        : override;

    const fromProvider = mergeMessages(
      zhCN[key] as Messages[K],
      locale.messages?.[key] as DeepPartial<Messages[K]> | undefined,
    );

    return mergeMessages(fromProvider, patch);
  });
}

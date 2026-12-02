import { mergeMessages, zhCN, type DeepPartial, type Messages } from '@animal-island/messages';
import {
  computed,
  defineComponent,
  inject,
  provide,
  toValue,
  type ComputedRef,
  type InjectionKey,
  type MaybeRefOrGetter,
  type PropType,
} from 'vue';

/**
 * 环境注入（PORTING-PLAN §6.4）的 Vue 版。
 *
 * 组件不直接读 document：浮层挂载点、ShadowRoot、减少动效都由上层注入。
 * 两个 Provider 都可缺省，缺省时 Modal 的 container = document.body。
 *
 * 与 React 版的差异只在取值方式：Provider 的 `value` 会被包成 computed，
 * useEnvironment / useLocale 返回 ComputedRef，这样使用方替换 value 时浮层可以跟着迁移。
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

type EnvironmentSource = MaybeRefOrGetter<Environment>;
type LocaleSource = MaybeRefOrGetter<Locale>;

const environmentKey: InjectionKey<EnvironmentSource> = Symbol('animal-island:environment');
const localeKey: InjectionKey<LocaleSource> = Symbol('animal-island:locale');

export const EnvironmentProvider = defineComponent({
  name: 'EnvironmentProvider',
  props: {
    value: { type: Object as PropType<Environment>, required: true },
  },
  setup(props, { slots }) {
    provide(
      environmentKey,
      computed(() => props.value),
    );
    return () => slots['default']?.() ?? null;
  },
});

export const LocaleProvider = defineComponent({
  name: 'LocaleProvider',
  props: {
    value: { type: Object as PropType<Locale>, required: true },
  },
  setup(props, { slots }) {
    provide(
      localeKey,
      computed(() => props.value),
    );
    return () => slots['default']?.() ?? null;
  },
});

export function useEnvironment(): ComputedRef<Environment> {
  const source = inject(environmentKey, null);
  return computed(() => (source === null ? {} : toValue(source)));
}

export function useLocale(): ComputedRef<Locale> {
  const source = inject(localeKey, null);
  return computed(() => (source === null ? {} : toValue(source)));
}

/**
 * 取某个组件的文案，按 prop → LocaleProvider → 内置默认值三层合并（§6.6）。
 * `LocaleProvider` 只做深合并，不内置任何翻译表。
 *
 * 返回 computed：Provider 文案或组件 messages prop 变化时，使用方会自动拿到新值。
 */
export function useScopedMessages<K extends keyof Messages>(
  key: K,
  override?: MaybeRefOrGetter<DeepPartial<Messages[K]> | undefined>,
): ComputedRef<Messages[K]> {
  const locale = useLocale();

  return computed(() => {
    const fromProvider = locale.value.messages?.[key] as DeepPartial<Messages[K]> | undefined;
    const fromLocale = mergeMessages(zhCN[key] as unknown as Messages[K], fromProvider);
    return mergeMessages(fromLocale, toValue(override));
  });
}

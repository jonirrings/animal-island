import { toValue, type FunctionalComponent, type MaybeRefOrGetter, type VNodeChild } from 'vue';

/**
 * 把 node 类型的 prop（字符串 / number / VNode）变成可以放进 `<component :is>` 的渲染函数。
 *
 * Vue 模板的插值只会把 VNode 字符串化，所以契约里的 `node` prop 统一走这里。
 * 返回的函数是函数式组件：每次父组件渲染都会重新求值，因此 prop 变化能够反映出来。
 */
export function nodeRenderer(source: MaybeRefOrGetter<VNodeChild>): FunctionalComponent {
  return () => toValue(source) as VNodeChild;
}

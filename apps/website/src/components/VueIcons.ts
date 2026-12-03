import { defineComponent, h, onMounted, ref, type Component } from 'vue';
import * as Icons from '@animal-island/vue-icons';

/**
 * 用 Vue 3 运行时真实挂载图标。
 *
 * 等价于 React 版本：按 PascalCase 名从包导出里取函数式组件。
 *
 * 这个文件是 `.ts` 而不是 `.js`：Astro 的类型检查器要看到明确的组件类型，
 * 才会把它当作 Vue 组件而不是一个普通对象；`.js` 加 `export default {}` 会被判定
 * 「不是有效组件」（ts 2604）。
 */

/**
 * 图标包的导出表。
 *
 * 包导出的键是 PascalCase 组件名，这里按名索引取出；断言成 Record 是因为
 * 具名导出在类型上是固定集合，无法直接用字符串下标访问。
 */
const ICONS = Icons as unknown as Record<string, Component>;

export default defineComponent({
  name: 'VueIcons',
  props: {
    /** 要渲染的 PascalCase 组件名，来自 build-data.mjs 生成的 comp 字段。 */
    names: { type: Array as () => string[], required: true },
    size: { type: Number, default: 48 },
  },
  setup(props) {
    const host = ref<HTMLElement | null>(null);
    const started = performance.now();

    onMounted(() => {
      const elapsed = Math.round(performance.now() - started);
      const element = host.value;
      if (!element) return;
      element.dataset.mountMs = String(elapsed);
      element.dataset.rendered = String(props.names.length);
      element.dataset.status = `mounted ${props.names.length} icons in ${elapsed}ms`;
    });

    return () => {
      const children = props.names.map((name) => {
        const Icon = ICONS[name];
        if (!Icon) return h('div', { class: 'rt-missing', key: name }, name);
        return h('div', { class: 'rt-cell', key: name, title: name }, [
          h(Icon, { size: props.size }),
          h('span', null, name),
        ]);
      });
      return h('div', { class: 'rt-grid', ref: host }, children);
    };
  },
});

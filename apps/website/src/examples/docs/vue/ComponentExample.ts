/**
 * 按 slug 动态加载对应的示例实现。
 *
 * 不静态 import 整份 Examples：那样每个组件页都会下载全部 20 个组件的示例。
 * registry 里的对象字面量让 Vite 为每个示例单独切一个 chunk，页面只取自己那份。
 *
 * 代价：SSR 阶段异步组件尚未就绪，静态 HTML 里是 fallback，示例在客户端 hydrate
 * 后才出现。页面主体（说明、props 表、DOM 契约）仍是服务端直出，不受影响。
 */
import { Suspense, computed, defineAsyncComponent, defineComponent, h, type Component } from 'vue';
import { Loading } from '@animal-island/vue';

import { EXAMPLES, type ExampleSlug } from './registry';

const cache = new Map<string, Component>();

export default defineComponent({
  name: 'ComponentExample',
  props: { slug: { type: String, required: true } },
  setup(props) {
    const current = computed<Component | null>(() => {
      if (!(props.slug in EXAMPLES)) return null;

      let Comp = cache.get(props.slug);
      if (!Comp) {
        Comp = defineAsyncComponent(EXAMPLES[props.slug as ExampleSlug]);
        cache.set(props.slug, Comp);
      }
      return Comp;
    });

    return () => {
      const Comp = current.value;
      if (!Comp) return h('p', { class: 'docs-empty' }, '该组件暂无实时预览。');

      // 用 Suspense 把异步示例包起来，加载期间显示库里的 Loading 遮罩，
      // 与参考站 demo 的 `Suspense fallback={<Loading type="circle" />}` 对齐。
      return h(Suspense, null, {
        default: () => h('div', { class: 'docs-preview__loading-wrap' }, [h(Comp)]),
        fallback: () => h(Loading, { type: 'circle', tip: '正在铺设小岛…' }),
      });
    };
  },
});

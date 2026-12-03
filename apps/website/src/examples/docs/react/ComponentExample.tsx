/**
 * 按 slug 动态加载对应的示例实现。
 *
 * 不静态 import 整份 Examples：那样每个组件页都会下载全部 20 个组件的示例。
 * registry 里的对象字面量让 Vite 为每个示例单独切一个 chunk，页面只取自己那份。
 *
 * 代价：SSR 阶段 lazy 会挂起，静态 HTML 里渲染的是 fallback，示例在客户端 hydrate
 * 后才出现。页面主体（说明、props 表、DOM 契约）仍是服务端直出，不受影响。
 */
import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react';
import { Loading } from '@animal-island/react';

import { EXAMPLES, type ExampleSlug } from './registry';

const cache = new Map<string, LazyExoticComponent<ComponentType>>();

function resolve(slug: string): LazyExoticComponent<ComponentType> | null {
  if (!(slug in EXAMPLES)) return null;

  let Component = cache.get(slug);
  if (!Component) {
    const loader = EXAMPLES[slug as ExampleSlug];
    Component = lazy(loader as () => Promise<{ default: ComponentType }>);
    cache.set(slug, Component);
  }
  return Component;
}

export default function ComponentExample({ slug }: { slug: string }) {
  const Component = resolve(slug);
  if (!Component) {
    return <p className="docs-empty">该组件暂无实时预览。</p>;
  }

  // 示例按需加载期间用库里的 Loading 做遮罩，与参考站 demo 的做法一致
  // （那边也是 `Suspense fallback={<Loading type="circle" active />}`）。
  return (
    <Suspense fallback={<Loading type="circle" tip="正在铺设小岛…" />}>
      <Component />
    </Suspense>
  );
}

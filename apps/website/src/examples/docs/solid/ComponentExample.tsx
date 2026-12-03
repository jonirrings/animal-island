/**
 * 按 slug 动态加载对应的示例实现。
 *
 * 不静态 import 整份 Examples：那样每个组件页都会下载全部 20 个组件的示例。
 * registry 里的对象字面量让 Vite 为每个示例单独切一个 chunk，页面只取自己那份。
 *
 * 代价：SSR 阶段 lazy 会挂起，静态 HTML 里渲染的是 fallback，示例在客户端 hydrate
 * 后才出现。页面主体（说明、props 表、DOM 契约）仍是服务端直出，不受影响。
 */
import { dynamic } from '@solidjs/web';
import { Loading as SolidLoading, lazy, type Component } from 'solid-js';
import { Loading } from '@animal-island/solid';
import type { JSX } from '@solidjs/web';

import { EXAMPLES, type ExampleSlug } from './registry';

const cache = new Map<string, Component>();

function resolve(slug: string): Component | null {
  if (!(slug in EXAMPLES)) return null;

  let Comp = cache.get(slug);
  if (!Comp) {
    Comp = lazy(EXAMPLES[slug as ExampleSlug] as () => Promise<{ default: Component }>);
    cache.set(slug, Comp);
  }
  return Comp;
}

function EmptyExample(): JSX.Element {
  return <p class="docs-empty">该组件暂无实时预览。</p>;
}

export default function ComponentExample(props: { slug: string }): JSX.Element {
  const Render = dynamic(() => resolve(props.slug) ?? EmptyExample);

  // 外层的 Loading 来自 solid-js（异步边界），与库里的 Loading 重名，
  // 因此后者不别名、前者改名为 SolidLoading。遮罩用库里的组件，
  // 与参考站 demo 的 `Suspense fallback={<Loading type="circle" />}` 一致。
  return (
    <SolidLoading fallback={<Loading type="circle" tip="正在铺设小岛…" />}>
      <Render />
    </SolidLoading>
  );
}

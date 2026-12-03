<script lang="ts">
  /**
   * 按 slug 动态加载对应的示例实现。
   *
   * 不静态 import 整份 Examples：那样每个组件页都会下载全部 20 个组件的示例。
   * registry 里的对象字面量让 Vite 为每个示例单独切一个 chunk，页面只取自己那份。
   *
   * 代价：SSR 阶段模块尚未加载，静态 HTML 里是 fallback，示例在客户端 hydrate
   * 后才出现。页面主体（说明、props 表、DOM 契约）仍是服务端直出，不受影响。
   */
  import type { Component } from 'svelte';
  import { Loading } from '@animal-island/svelte';

  import { EXAMPLES, type ExampleSlug } from './registry';

  let { slug }: { slug: string } = $props();

  const cache = new Map<string, Component>();
  let Dynamic = $state<Component | null>(null);

  $effect(() => {
    const key = slug;
    Dynamic = null;

    if (!(key in EXAMPLES)) return;

    let cancelled = false;
    const cached = cache.get(key);
    if (cached) {
      Dynamic = cached;
      return;
    }

    EXAMPLES[key as ExampleSlug]().then((mod) => {
      cache.set(key, mod.default);
      if (!cancelled) Dynamic = mod.default;
    });

    return () => {
      cancelled = true;
    };
  });
</script>

{#if !(slug in EXAMPLES)}
  <p class="docs-empty">该组件暂无实时预览。</p>
{:else if Dynamic}
  <Dynamic />
{:else}
  <!-- 示例按需加载期间用库里的 Loading 做遮罩，与参考站 demo 的做法一致。 -->
  <Loading type="circle" tip="正在铺设小岛…" />
{/if}

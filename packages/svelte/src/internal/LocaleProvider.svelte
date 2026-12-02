<script lang="ts">
  import type { Snippet } from 'svelte';

  import { provideLocale, type Locale } from './context.js';

  let { value = {}, children }: { value?: Locale; children?: Snippet } = $props();

  // Svelte 的 context 只在组件初始化期间可写；这里没有 DOM 输出，直接把 children 透传。
  // context 值是初始化快照，和 React Provider 的 value 语义一致。
  // svelte-ignore state_referenced_locally
  provideLocale(value);
</script>

{@render children?.()}

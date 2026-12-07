<script lang="ts">
  /**
   * 动态组件的外壳。
   *
   * Svelte 5 允许把「指向组件的变量」直接当标签用，所以不需要为 44 个组件
   * 各写一份夹具。`text` 放进标签内部，等价于传 children snippet 给组件。
   */
  import * as Lib from '@animal-island/svelte';

  let {
    name,
    props = {},
    text,
  }: { name: string; props?: Record<string, unknown>; text?: string } = $props();

  const Comp = $derived((Lib as Record<string, unknown>)[name] as typeof Lib.Button | undefined);
</script>

{#if Comp}
  <Comp {...props}>{text}</Comp>
{/if}

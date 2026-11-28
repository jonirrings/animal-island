<script lang="ts">
  import Self from './IconNodes.svelte';
  import { scaleStrokeAttributes } from '@animal-island/icon-core';
  import type { IconNode } from './types';

  let { nodes, factor = 1 }: { nodes: IconNode[]; factor?: number } = $props();
</script>

{#each nodes as [tag, attributes, children]}
  <svelte:element this={tag} {...scaleStrokeAttributes(attributes, factor)}>
    {#if children && children.length > 0}
      <Self nodes={children} {factor} />
    {/if}
  </svelte:element>
{/each}

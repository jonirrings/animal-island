<script lang="ts">
  import Collapse from '../../src/collapse/Collapse.svelte';

  let { initial = false }: { initial?: boolean } = $props();
  // svelte-ignore state_referenced_locally
  let open = $state(initial);
</script>

{#snippet question()}问题{/snippet}
{#snippet answer()}答案{/snippet}

<Collapse bind:expanded={open} {question} {answer} />
<output data-testid="value">{open}</output>

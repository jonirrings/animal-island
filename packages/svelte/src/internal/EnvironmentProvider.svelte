<script lang="ts">
  import type { Snippet } from 'svelte';

  import { provideEnvironment, type Environment } from './context.js';

  let { value = {}, children }: { value?: Environment; children?: Snippet } = $props();

  // context 值是初始化快照；
  // svelte-ignore state_referenced_locally
  provideEnvironment(value);
</script>

{@render children?.()}

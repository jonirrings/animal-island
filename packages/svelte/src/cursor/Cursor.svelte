<script lang="ts">
  import { cx } from '../internal/attrs.js';
  import type { CursorProps } from './types.js';

  let {
    type = 'default',
    forceAll = true,
    class: klass,
    className,
    children,
    ...rest
  }: CursorProps = $props();

  // 只输出 animal-cursor* 类名与 CSS 变量，样式在 @animal-island/styles。
  // 组件包不 import 任何 css（§4.1）。
  const classes = $derived(
    cx(
      'animal-cursor',
      forceAll ? 'animal-cursor--force' : 'animal-cursor--scoped',
      type === 'raindrop' && 'animal-cursor--raindrop',
      className,
      klass,
    ),
  );
</script>

<div {...rest} data-part="root" class={classes}>
  {#if typeof children === 'string'}
    {children}
  {:else}
    {@render children?.()}
  {/if}
</div>

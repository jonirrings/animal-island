<script lang="ts">
  import { setContext } from 'svelte';

  import { cx } from '../internal/attrs.js';
  import { AVATAR_GROUP_CONTEXT } from './context.js';
  import type { AvatarGroupProps } from './types.js';

  let {
    items = [],
    maxCount,
    maxStyle,
    size,
    shape,
    gap = 8,
    className,
    class: klass,
    style,
    ...rest
  }: AvatarGroupProps = $props();

  // 传 getter 而不是值：setContext 只在初始化时执行一次，直接传值会冻结组级 props。
  setContext(AVATAR_GROUP_CONTEXT, {
    get size() {
      return size;
    },
    get shape() {
      return shape;
    },
  });

  const limit = $derived(
    typeof maxCount === 'number' && maxCount > 0 ? Math.min(maxCount, items.length) : items.length,
  );
  const shown = $derived(items.slice(0, limit));
  const overflow = $derived(Math.max(0, items.length - limit));

  const rootClass = $derived(cx('animal-avatar-group', className, klass));
</script>

<div
  {...rest}
  class={rootClass}
  data-part="root"
  style="--avatar-group-gap: {gap}px; {style ?? ''}"
>
  {#each shown as item, index (index)}
    {@render item()}
  {/each}
  {#if overflow > 0}
    <span class="animal-avatar-group__more" data-part="more" style={maxStyle}>+{overflow}</span>
  {/if}
</div>

<script lang="ts">
  import { cx } from '../internal/attrs.js';
  import type { SkeletonButtonProps } from './types.js';

  let {
    size = 'middle',
    active = true,
    className,
    class: klass,
    ...rest
  }: SkeletonButtonProps = $props();

  const BTN_SIZE = {
    small: { width: 80, height: 32 },
    middle: { width: 100, height: 45 },
    large: { width: 130, height: 48 },
  } as const;

  const dim = $derived(BTN_SIZE[size]);
</script>

<div
  {...rest}
  class={cx('animal-skeleton', 'animal-skeleton--btn', className, klass)}
  data-part="root"
  data-active={active ? '' : undefined}
  style="width: {dim.width}px; height: {dim.height}px; border-radius: 50px"
  aria-hidden="true"
></div>

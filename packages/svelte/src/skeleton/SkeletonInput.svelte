<script lang="ts">
  import { cx } from '../internal/attrs.js';
  import type { SkeletonInputProps } from './types.js';

  let {
    size = 'middle',
    active = true,
    className,
    class: klass,
    ...rest
  }: SkeletonInputProps = $props();

  const INPUT_SIZE = {
    small: { width: 160, height: 32 },
    middle: { width: 200, height: 40 },
    large: { width: 240, height: 48 },
  } as const;

  const dim = $derived(INPUT_SIZE[size]);
</script>

<div
  {...rest}
  class={cx('animal-skeleton', 'animal-skeleton--input', className, klass)}
  data-part="root"
  data-active={active ? '' : undefined}
  style="width: {dim.width}px; height: {dim.height}px; border-radius: 50px"
  aria-hidden="true"
></div>

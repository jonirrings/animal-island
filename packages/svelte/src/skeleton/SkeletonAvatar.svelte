<script lang="ts">
  import { cx } from '../internal/attrs.js';
  import type { SkeletonAvatarProps } from './types.js';

  let {
    size = 'middle',
    shape = 'circle',
    active = true,
    className,
    class: klass,
    ...rest
  }: SkeletonAvatarProps = $props();

  const AVATAR_SIZE = { small: 32, middle: 44, large: 56 } as const;

  const px = $derived(AVATAR_SIZE[size]);
</script>

<div
  {...rest}
  class={cx('animal-skeleton', 'animal-skeleton--avatar', className, klass)}
  data-part="root"
  data-active={active ? '' : undefined}
  data-shape={shape === 'square' ? '' : undefined}
  style="width: {px}px; height: {px}px; border-radius: {shape === 'circle' ? '50%' : '12px'}"
  aria-hidden="true"
></div>

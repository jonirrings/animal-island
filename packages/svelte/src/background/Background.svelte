<script lang="ts">
  import { cx } from '../internal/attrs.js';
  import type { BackgroundProps } from './types.js';

  let {
    type = 'default',
    children,
    className,
    class: klass,
    ...rest
  }: BackgroundProps = $props();

  const SCENE_TYPES = new Set(['sweet-corner', 'coffee-break']);

  const scene = $derived(SCENE_TYPES.has(type) ? type : undefined);
  const rootClass = $derived(cx('animal-background', `animal-background--${type}`, className, klass));
</script>

<div {...rest} class={rootClass} data-part="root" data-scene={scene}>
  {@render children?.()}
</div>

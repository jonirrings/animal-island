<script lang="ts">
  import { cx } from '../internal/attrs.js';
  import type { CardProps } from './types.js';

  let {
    type = 'default',
    color = 'default',
    pattern = 'none',
    hoverable = false,
    children,
    className,
    class: klass,
    ...rest
  }: CardProps = $props();

  const rootClass = $derived(
    cx(
      'animal-card',
      `animal-card--${type}`,
      color !== 'default' && `animal-card--color-${color}`,
      pattern !== 'none' && `animal-card--pattern-${pattern}`,
      className,
      klass,
    ),
  );
</script>

<div {...rest} class={rootClass} data-part="root" data-hoverable={hoverable ? '' : undefined}>
  {@render children?.()}
</div>

<script lang="ts">
  import IconNodes from './IconNodes.svelte';
  import {
    BASE_STROKE_WIDTH,
    NAIVE_PALETTE,
    pickStrokeWidth,
    resolveStrokeWidth,
    safeDimension,
  } from '@animal-island/icon-core';
  import type { IconData, IconProps } from './types';

  let {
    icon,
    size,
    width,
    height,
    color,
    fill,
    strokeWidth,
    'stroke-width': kebabStrokeWidth,
    title,
    class: className,
    children,
    ...rest
  }: IconProps & { icon: IconData } = $props();

  const rawStroke = $derived(
    pickStrokeWidth({ strokeWidth, 'stroke-width': kebabStrokeWidth }),
  );
  const resolved = $derived(safeDimension(size, 24));
  const factor = $derived(resolveStrokeWidth(rawStroke) / BASE_STROKE_WIDTH);
  const hasA11y = $derived(
    title != null ||
      children != null ||
      Object.entries(rest).some(
        ([key, value]) => (key.startsWith('aria-') || key === 'role') && value != null,
      ),
  );
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  viewBox={icon.viewBox}
  width={safeDimension(width, resolved)}
  height={safeDimension(height, resolved)}
  {...icon.root}
  stroke={color ?? NAIVE_PALETTE.ink}
  fill={fill ?? 'none'}
  stroke-width={resolveStrokeWidth(rawStroke)}
  role={title ? 'img' : undefined}
  aria-hidden={hasA11y ? undefined : 'true'}
  class={className}
  {...rest}
>
  {#if title != null}<title>{title}</title>{/if}
  <IconNodes nodes={icon.node} factor={factor} />
  {@render children?.()}
</svg>

<script lang="ts">
  import { cx } from '../internal/attrs.js';
  import type { SkeletonProps } from './types.js';

  let {
    loading = true,
    variant = 'text',
    active = true,
    rows = 3,
    width,
    rowWidths,
    widthValue,
    heightValue,
    children,
    className,
    class: klass,
    style,
    ...rest
  }: SkeletonProps = $props();

  const DEFAULT_PARAGRAPH_WIDTHS = ['100%', '92%', '84%', '76%', '68%'];

  const toCss = (value: number | string | undefined, fallback: number | string) => {
    const actual = value ?? fallback;
    return typeof actual === 'number' ? `${actual}px` : actual;
  };

  const sizeStyle = $derived.by(() => {
    if (variant === 'paragraph') return undefined;
    if (variant === 'circle') {
      const size = toCss(widthValue ?? heightValue, 44);
      return `width:${size};height:${size}`;
    }
    if (variant === 'rect') {
      return `width:${toCss(widthValue, '100%')};height:${toCss(heightValue, 120)}`;
    }
    return `width:${toCss(width, '100%')};height:${toCss(heightValue, 16)}`;
  });

  const paragraphWidths = $derived.by(() => {
    const configured =
      Array.isArray(rowWidths) && rowWidths.length > 0 ? rowWidths : DEFAULT_PARAGRAPH_WIDTHS;
    const count = Math.max(1, rows);
    return Array.from({ length: count }, (_, index) =>
      toCss(configured[index] ?? configured[configured.length - 1], '100%'),
    );
  });

  const rootClass = $derived(cx('animal-skeleton', `animal-skeleton--${variant}`, className, klass));
</script>

{#if !loading && children}
  {@render children()}
{:else}
  <div
    {...rest}
    class={rootClass}
    data-part="root"
    data-active={active ? '' : undefined}
    style={sizeStyle ?? style}
    aria-hidden="true"
  >
    {#if variant === 'paragraph'}
      {#each paragraphWidths as lineWidth, index (index)}
        <div class="animal-skeleton__line" data-part="line" style="width: {lineWidth}"></div>
      {/each}
    {/if}
  </div>
{/if}

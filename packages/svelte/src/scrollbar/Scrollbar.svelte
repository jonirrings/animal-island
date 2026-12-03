<script lang="ts">
  import { normalizeThumbSize } from '@animal-island/core';

  import { cx } from '../internal/attrs.js';
  import type { ScrollbarProps } from './types.js';

  let {
    height,
    maxHeight,
    width,
    maxWidth,
    direction = 'vertical',
    thumbColor,
    thumbSize = 8,
    showTrack = false,
    children,
    className,
    class: klass,
    style,
    ...rest
  }: ScrollbarProps = $props();

  const toCss = (value: number | string | undefined) =>
    typeof value === 'number' ? `${value}px` : value;

  const size = $derived(normalizeThumbSize(thumbSize));
  const rootClass = $derived(cx('animal-scrollbar', `animal-scrollbar--${direction}`, className, klass));
  const rootStyle = $derived(
    [
      `height:${toCss(height) ?? ''}`,
      `max-height:${toCss(maxHeight) ?? ''}`,
      `width:${toCss(width) ?? ''}`,
      `max-width:${toCss(maxWidth) ?? ''}`,
      `--animal-scrollbar-size:${size}px`,
      thumbColor ? `--animal-scrollbar-thumb:${thumbColor}` : '',
      style ?? '',
    ]
      .filter((part) => !part.endsWith(':'))
      .join(';'),
  );
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -- 滚动区需要焦点，方向键才能滚动 -->
<div
  {...rest}
  class={rootClass}
  style={rootStyle}
  data-part="root"
  data-show-track={showTrack ? '' : undefined}
  data-hidden={size === 0 ? '' : undefined}
  tabindex="0"
>
  {@render children?.()}
</div>

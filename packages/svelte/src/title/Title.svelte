<script lang="ts">
  import { cx } from '../internal/attrs.js';
  import type { TitleProps } from './types.js';

  let {
    size = 'middle',
    color = 'default',
    variant = 'ribbon',
    children,
    className,
    class: klass,
    ...rest
  }: TitleProps = $props();

  const tint = $derived(color === 'default' ? undefined : `animal-title--color-${color}`);
  const rootClass = $derived(
    cx('animal-title', `animal-title--${size}`, `animal-title--${variant}`, className, klass),
  );
</script>

<span {...rest} class={rootClass} data-part="root">
  {#if variant === 'layer'}
    <span data-part="layer" class={cx('animal-title__layer', tint)}>
      <span data-part="layerFront" class="animal-title__layer-front">{@render children?.()}</span>
    </span>
  {:else if variant === 'tab'}
    <span data-part="tab" class={cx('animal-title__tab', tint)}>
      <span data-part="tabText" class="animal-title__tab-text">{@render children?.()}</span>
    </span>
  {:else}
    <span data-part="ribbon" class={cx('animal-title__ribbon', tint)}>
      <span
        data-part="ribbonBack"
        class="animal-title__ribbon-back animal-title__ribbon-back--left"
        aria-hidden="true"
      ></span>
      <span
        data-part="ribbonBack"
        class="animal-title__ribbon-back animal-title__ribbon-back--right"
        aria-hidden="true"
      ></span>
      <span
        data-part="ribbonFold"
        class="animal-title__ribbon-fold animal-title__ribbon-fold--left"
        aria-hidden="true"
      ></span>
      <span
        data-part="ribbonFold"
        class="animal-title__ribbon-fold animal-title__ribbon-fold--right"
        aria-hidden="true"
      ></span>
      <span data-part="ribbonFront" class="animal-title__ribbon-front" aria-hidden="true"></span>
      <span data-part="ribbonText" class="animal-title__ribbon-text">{@render children?.()}</span>
    </span>
  {/if}
</span>

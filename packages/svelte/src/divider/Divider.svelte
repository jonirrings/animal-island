<script lang="ts">
  import { iconCycles } from '@animal-island/core';

  import { cx } from '../internal/attrs.js';
  import type { DividerProps } from './types.js';

  let {
    type = 'dashed-brown',
    animated = true,
    icon,
    iconSize = 24,
    iconGap = 8,
    className,
    class: klass,
    ...rest
  }: DividerProps = $props();

  let root = $state<HTMLDivElement | null>(null);
  let cycles = $state(1);
  let playing = $state(false);

  const iconMode = $derived(icon !== undefined && icon !== null);

  $effect(() => {
    const element = root;
    if (!element || !iconMode) return;

    const update = () => {
      cycles = iconCycles(element.clientWidth, iconSize, iconGap);
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  });

  // 波浪只在视口内且页面可见时播放，避免后台或离屏装饰持续重绘。
  $effect(() => {
    const element = root;
    if (!element || iconMode || type !== 'ocean-wave' || !animated) {
      playing = false;
      return;
    }

    let visible = typeof IntersectionObserver === 'undefined';
    const update = () => {
      playing = visible && !document.hidden;
    };

    const observer =
      typeof IntersectionObserver === 'undefined'
        ? undefined
        : new IntersectionObserver(([entry]) => {
            visible = entry?.isIntersecting ?? false;
            update();
          });

    observer?.observe(element);
    document.addEventListener('visibilitychange', update);
    update();

    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  });

  const rootClass = $derived(
    cx(
      'animal-divider',
      iconMode ? 'animal-divider--icon' : `animal-divider--${type}`,
      className,
      klass,
    ),
  );
</script>

<div {...rest} bind:this={root} class={rootClass} data-part="root" data-icon={iconMode ? '' : undefined}>
  {#if iconMode}
    {#each Array.from({ length: cycles }, (_, index) => index) as index (index)}
      <div class="animal-divider__icon-cycle" data-part="iconCycle">
        {@render icon?.()}
        {#if index < cycles - 1}
          <span class="animal-divider__icon-gap" data-part="iconGap" style="width: {iconGap}px">
            <span class="animal-divider__icon-line" data-part="iconLine"></span>
          </span>
        {/if}
      </div>
    {/each}
  {:else if type === 'ocean-wave'}
    <span
      aria-hidden="true"
      data-part="wave"
      class="animal-divider__wave"
      style="--animal-wave-play-state: {playing ? 'running' : 'paused'}"
    ></span>
  {/if}
</div>

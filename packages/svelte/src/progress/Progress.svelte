<script lang="ts">
  import { cx } from '../internal/attrs.js';
  import type { ProgressProps } from './types.js';

  let {
    percent,
    size = 'middle',
    variant,
    tone = 'mint',
    color,
    wave = false,
    animated = true,
    showInfo = true,
    infoFormat,
    infoPosition = 'right',
    duration = 0.6,
    ariaLabel,
    ariaLabelledby,
    className,
    class: klass,
    style,
    ...rest
  }: ProgressProps = $props();

  const INSIDE_MIN_FILL = 18;

  let track = $state<HTMLDivElement | null>(null);
  let trackWidth = $state(0);

  const safePercent = $derived.by(() => {
    if (typeof percent !== 'number' || Number.isNaN(percent)) return 0;
    return Math.max(0, Math.min(100, percent));
  });

  const renderedInfo = $derived(infoFormat ? infoFormat(safePercent) : `${Math.round(safePercent)}%`);

  $effect(() => {
    const element = track;
    // 读 size 让尺寸变化时重新测量
    void size;
    if (!element) return;

    trackWidth = element.clientWidth;
    if (typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      trackWidth = element.clientWidth;
    });
    observer.observe(element);
    return () => observer.disconnect();
  });

  const fillStyle = $derived.by(() => {
    const parts = [`width:${safePercent}%`, `transition-duration:${duration}s`];
    if (variant) {
      parts.push('background-repeat:no-repeat', 'background-position:left top');
      parts.push(`background-size:${trackWidth > 0 ? `${trackWidth}px auto` : '100% auto'}`);
    } else if (color) {
      parts.push(`background-color:${color}`);
      parts.push(
        'background-image:linear-gradient(180deg, rgb(255 255 255 / 24%), transparent 60%, rgb(61 52 40 / 8%))',
      );
    }
    return parts.join(';');
  });

  const insideVisible = $derived(showInfo && infoPosition === 'inside' && safePercent >= INSIDE_MIN_FILL);
  const insideFallback = $derived(showInfo && infoPosition === 'inside' && safePercent < INSIDE_MIN_FILL);
  const wavePlaying = $derived(wave && animated && safePercent > 0 && safePercent < 100);

  const rootClass = $derived(cx('animal-progress', className, klass));
</script>

<div
  {...rest}
  class={rootClass}
  style={style}
  data-part="root"
  role="progressbar"
  aria-valuemin="0"
  aria-valuemax="100"
  aria-valuenow={Math.round(safePercent)}
  aria-valuetext={renderedInfo}
  aria-label={ariaLabel}
  aria-labelledby={ariaLabelledby}
>
  <div class="animal-progress__row animal-progress__row--{infoPosition}" data-part="row">
    {#if showInfo && infoPosition === 'top'}
      <div class="animal-progress__info animal-progress__info--top" data-part="info">
        {renderedInfo}
      </div>
    {/if}

    <div
      bind:this={track}
      class="animal-progress__track animal-progress__track--{size}"
      data-part="track"
    >
      <div
        class="animal-progress__fill"
        data-part="fill"
        data-scene={variant}
        data-tone={tone}
        data-no-transition={duration === 0 ? '' : undefined}
        style={fillStyle}
      >
        {#if wave}
          <span
            class="animal-progress__wave"
            data-part="wave"
            aria-hidden="true"
            style="--animal-wave-play-state: {wavePlaying ? 'running' : 'paused'}"
          ></span>
        {/if}
        {#if insideVisible}
          <span class="animal-progress__info-inside" data-part="infoInside">{renderedInfo}</span>
        {/if}
      </div>
      {#if insideFallback}
        <span
          class="animal-progress__info-inside animal-progress__info-inside--fallback"
          data-part="infoInside"
        >
          {renderedInfo}
        </span>
      {/if}
    </div>

    {#if showInfo && infoPosition === 'right'}
      <div class="animal-progress__info animal-progress__info--right" data-part="info">
        {renderedInfo}
      </div>
    {/if}
  </div>
</div>

<script lang="ts">
  import { resolveTimeParts } from '@animal-island/core';

  import { cx } from '../internal/attrs.js';
  import type { TimeProps } from './types.js';

  let {
    variant = 'default',
    weekdayFormat = 'dddd',
    dateFormat,
    locale = 'en',
    className,
    class: klass,
    ...rest
  }: TimeProps = $props();

  /** SSR 首帧为 null，渲染等宽占位串；effect 只在客户端运行。 */
  let now = $state<Date | null>(null);

  $effect(() => {
    now = new Date();
    const timer = setInterval(() => {
      now = new Date();
    }, 1_000);
    return () => clearInterval(timer);
  });

  const parts = $derived(resolveTimeParts(now, { locale, weekdayFormat, dateFormat }));
  const rootClass = $derived(cx('animal-time', `animal-time--${variant}`, className, klass));
</script>

<div {...rest} data-part="root" role="timer" aria-live="off" class={rootClass}>
  <div data-part="clock" class="animal-time__clock">{parts.hour}<span
      data-part="colon"
      class="animal-time__colon">:</span>{parts.minute}</div>

  {#if variant === 'game'}
    <div data-part="divider" class="animal-time__divider" aria-hidden="true"></div>
    <div data-part="gameDate" class="animal-time__game-date">
      <span data-part="gameMonthDay" class="animal-time__game-month-day">{parts.monthDay}</span>
      <span data-part="gameWeekday" class="animal-time__game-weekday">{parts.weekday}</span>
    </div>
  {:else}
    <div data-part="date" class="animal-time__date">
      <span data-part="weekday" class="animal-time__weekday">{parts.weekday}</span>
      <span data-part="dot" class="animal-time__dot" aria-hidden="true">·</span>
      <span data-part="monthDay" class="animal-time__month-day">{parts.monthDay}</span>
    </div>
  {/if}
</div>

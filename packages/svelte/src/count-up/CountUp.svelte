<script lang="ts">
  import { decimalCount, formatCount, resolveCountUpEasing } from '@animal-island/core';
  import { onDestroy, untrack } from 'svelte';

  import { cx } from '../internal/attrs.js';
  import type { CountUpProps } from './types.js';

  let {
    start = 0,
    end,
    duration = 2,
    isCounting = false,
    decimalPlaces,
    decimalSeparator = '.',
    thousandsSeparator = '',
    easing = 'easeOutCubic',
    formatter,
    updateInterval = 0,
    prefix,
    suffix,
    size = 'middle',
    variant = 'default',
    bordered = false,
    celebrate = false,
    onUpdate,
    onComplete,
    children,
    className,
    class: klass,
    style,
    ...rest
  }: CountUpProps = $props();

  /** 庆祝动效的总时长（ms），略大于 CSS 动画时长，用于自动摘掉状态以便下次重播。 */
  const CELEBRATE_DURATION = 900;

  const places = $derived(decimalPlaces ?? Math.max(decimalCount(start), decimalCount(end)));

  // svelte-ignore state_referenced_locally
  let display = $state(start);
  let counting = $state(false);
  let celebrating = $state(false);
  /** 递增即重启动画：reset 与 onComplete 的重播都靠它触发主 effect */
  let runToken = $state(0);

  let frame: number | null = null;
  let repeatTimer: ReturnType<typeof setTimeout> | null = null;
  let celebrateTimer: ReturnType<typeof setTimeout> | null = null;
  let elapsed = 0;
  let lastTimestamp: number | null = null;
  let completed = false;
  let pendingStart: number | undefined;
  /** 上一次真正渲染出来的文案，用于跳过文案没变的帧 */
  let formatted: string | null = null;
  /** 已生效的 起始值|目标值|时长 组合，变化即重新开始 */
  // svelte-ignore state_referenced_locally
  let target = `${start}|${end}|${duration}`;
  let token = 0;

  const formatValue = (input: number) =>
    formatter
      ? formatter(input)
      : formatCount(input, {
          decimalPlaces: places,
          decimalSeparator,
          thousandsSeparator,
        });

  /**
   * 用 rAF 推进一条线性时间轴，再把缓动后的进度插值到 [start, end]。
   * 只在格式化文案真正变化时提交渲染：长时长动画因此不会每帧重建 DOM。
   *
   * 依赖只认 isCounting / start / end / duration / runToken（与 React 版一致）：
   * 动画循环里要读的最新值都放在 untrack 里，避免其它 prop 变化重启动效。
   */
  $effect(() => {
    const nextStart = start;
    const nextEnd = end;
    const nextDuration = duration;
    const nextToken = runToken;
    const nextCounting = isCounting;

    return untrack(() => {
      const clearFrame = () => {
        if (frame !== null) {
          cancelAnimationFrame(frame);
          frame = null;
        }
      };
      const clearRepeat = () => {
        if (repeatTimer !== null) {
          clearTimeout(repeatTimer);
          repeatTimer = null;
        }
      };

      /** 只在渲染文案真的变化时才写 display */
      const commit = (next: number, force = false) => {
        const rendered = formatValue(next);
        const key = typeof rendered === 'string' || typeof rendered === 'number' ? String(rendered) : null;
        if (!force && key !== null && key === formatted) return;
        formatted = key;
        display = next;
      };

      const finish = (elapsedMs: number) => {
        completed = true;
        lastTimestamp = null;
        counting = false;
        commit(nextEnd, true);

        if (celebrate) {
          celebrating = true;
          if (celebrateTimer !== null) clearTimeout(celebrateTimer);
          celebrateTimer = setTimeout(() => {
            celebrateTimer = null;
            celebrating = false;
          }, CELEBRATE_DURATION);
        }

        const result = onComplete?.(elapsedMs / 1_000);
        if (result && result.shouldRepeat) {
          clearRepeat();
          repeatTimer = setTimeout(
            () => {
              repeatTimer = null;
              pendingStart = result.newStartAt;
              runToken += 1;
            },
            Math.max(0, result.delay ?? 0) * 1_000,
          );
        }
      };

      const totalMs = Math.max(0, nextDuration) * 1_000;

      const step = (timestamp: number): void => {
        frame = null;
        // 首帧只记录时间基准，保证 elapsed 从 0 开始
        if (lastTimestamp === null) {
          lastTimestamp = timestamp;
          frame = requestAnimationFrame(step);
          return;
        }

        elapsed += timestamp - lastTimestamp;
        lastTimestamp = timestamp;

        const intervalMs = Math.max(0, updateInterval) * 1_000;
        // updateInterval > 0 时把时间轴量化，取值只在间隔边界变化
        const quantized = intervalMs > 0 ? Math.floor(elapsed / intervalMs) * intervalMs : elapsed;
        const done = elapsed >= totalMs;
        const progress = done ? 1 : Math.min(1, Math.max(0, quantized / totalMs));
        const next = done
          ? nextEnd
          : nextStart + (nextEnd - nextStart) * resolveCountUpEasing(easing)(progress);

        onUpdate?.(next);

        if (done) {
          finish(elapsed);
          return;
        }

        commit(next);
        frame = requestAnimationFrame(step);
      };

      // 起始值 / 目标值 / 时长变化时重播；reset 与重播通过 runToken 触发
      const targetKey = `${nextStart}|${nextEnd}|${nextDuration}`;
      const restart = targetKey !== target || nextToken !== token;
      const pendingStartValue = pendingStart;
      target = targetKey;
      token = nextToken;

      if (restart) {
        elapsed = 0;
        lastTimestamp = null;
        completed = false;
        celebrating = false;
        commit(typeof pendingStartValue === 'number' ? pendingStartValue : nextStart, true);
      }
      pendingStart = undefined;

      if (!nextCounting || completed) {
        counting = false;
        return undefined;
      }

      // 环境不支持 rAF（老浏览器 / 非可视化环境）时退化为静态展示，不抛错
      if (typeof requestAnimationFrame !== 'function' || typeof cancelAnimationFrame !== 'function') {
        counting = false;
        return undefined;
      }

      // duration=0 直接到位；onComplete 仍可能排下重播计时器，所以同样要交出 cleanup
      if (totalMs === 0) {
        finish(0);
        return () => {
          clearFrame();
          clearRepeat();
        };
      }

      lastTimestamp = null;
      counting = true;
      frame = requestAnimationFrame(step);

      return () => {
        clearFrame();
        clearRepeat();
      };
    });
  });

  function reset(newStartAt?: number) {
    pendingStart = newStartAt;
    runToken += 1;
  }

  onDestroy(() => {
    if (celebrateTimer !== null) clearTimeout(celebrateTimer);
  });

  // 计数过程中不打扰读屏，静止后再播报最终值（走默认格式，不经过 formatter）
  const readable = $derived(
    counting
      ? ''
      : formatCount(display, {
          decimalPlaces: places,
          decimalSeparator,
          thousandsSeparator,
        }),
  );

  const celebrateText = $derived(
    celebrate && typeof celebrate === 'object' ? celebrate.text : undefined,
  );

  const rootClass = $derived(
    cx(
      'animal-count-up',
      `animal-count-up--${size}`,
      `animal-count-up--${variant}`,
      className,
      klass,
    ),
  );
</script>

<div
  {...rest}
  data-part="root"
  class={rootClass}
  style={style}
  data-bordered={bordered ? '' : undefined}
  data-counting={counting ? '' : undefined}
  data-celebrating={celebrating ? '' : undefined}
  role="status"
>
  <span data-part="plateWrap" class="animal-count-up__plate-wrap">
    {#if celebrating}
      <span data-part="effects" class="animal-count-up__effects" aria-hidden="true">
        <span data-part="ring" class="animal-count-up__ring"></span>
        <span data-part="ring" class="animal-count-up__ring"></span>
        <span data-part="sparkles" class="animal-count-up__sparkles">
          <span data-part="sparkle" class="animal-count-up__sparkle"></span>
          <span data-part="sparkle" class="animal-count-up__sparkle"></span>
          <span data-part="sparkle" class="animal-count-up__sparkle"></span>
          <span data-part="sparkle" class="animal-count-up__sparkle"></span>
        </span>
        {#if celebrateText !== undefined}
          <span data-part="badgeWrap" class="animal-count-up__badge-wrap">
            <span data-part="badge" class="animal-count-up__badge">
              {#if typeof celebrateText === 'string'}
                {celebrateText}
              {:else}
                {@render celebrateText()}
              {/if}
            </span>
          </span>
        {/if}
      </span>
    {/if}

    <span data-part="plate" class="animal-count-up__plate" aria-hidden="true">
      {#if prefix !== undefined}
        <span data-part="affix" class="animal-count-up__affix">
          {#if typeof prefix === 'string'}
            {prefix}
          {:else}
            {@render prefix()}
          {/if}
        </span>
      {/if}

      <span data-part="number" class="animal-count-up__number">
        {#if children}
          {@render children({ value: display, reset })}
        {:else}
          {formatValue(display)}
        {/if}
      </span>

      {#if suffix !== undefined}
        <span data-part="affix" class="animal-count-up__affix">
          {#if typeof suffix === 'string'}
            {suffix}
          {:else}
            {@render suffix()}
          {/if}
        </span>
      {/if}
    </span>
  </span>

  <span data-part="srOnly" class="animal-count-up__sr-only">{readable}</span>
</div>

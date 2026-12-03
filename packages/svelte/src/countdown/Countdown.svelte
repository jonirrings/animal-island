<script lang="ts">
  import {
    countdownPlaceholder,
    parseCountdownFormat,
    resolveCountdownReminderColor,
    resolveCountdownShake,
    splitCountdownSeconds,
    DEFAULT_COUNTDOWN_REMINDERS,
  } from '@animal-island/core';
  import { onMount, untrack } from 'svelte';

  import { cx } from '../internal/attrs.js';
  import DigitRoll from './DigitRoll.svelte';
  import type { CountdownProps } from './types.js';

  let {
    value,
    format = 'HH:mm:ss',
    prefix,
    size = 'middle',
    variant = 'default',
    bordered = false,
    reminder = false,
    shake = false,
    onChange,
    onFinish,
    className,
    class: klass,
    style,
    ...rest
  }: CountdownProps = $props();

  const toTimestamp = (input: number | Date) => (input instanceof Date ? input.getTime() : input);

  let remaining = $state(0);
  let mounted = $state(false);
  let motionVisible = $state(false);
  let rootEl = $state<HTMLDivElement | null>(null);

  /** 归零后只触发一次 onFinish；每次因 deadline 重启时复位。 */
  let finished = false;
  let timer: ReturnType<typeof setInterval> | undefined;

  const deadline = $derived(toTimestamp(value));
  const shakeOptions = $derived(resolveCountdownShake(shake));

  onMount(() => {
    mounted = true;
  });

  // 与 React 版一致：deadline 变化时重启计时；归零后停表，避免空转。
  // mounted 之前不启动，保证首帧仍是等宽占位串。
  $effect(() => {
    if (!mounted) return;

    const end = deadline;
    finished = false;
    if (timer !== undefined) {
      clearInterval(timer);
      timer = undefined;
    }

    const update = () => {
      const next = Math.max(0, end - Date.now());
      remaining = next;
      untrack(() => onChange?.(next));

      if (next === 0) {
        if (!finished) {
          finished = true;
          untrack(() => onFinish?.());
        }
        // 归零后停表，避免空转
        if (timer !== undefined) {
          clearInterval(timer);
          timer = undefined;
        }
      }
      return next;
    };

    if (update() > 0) timer = setInterval(update, 250);

    return () => {
      if (timer !== undefined) {
        clearInterval(timer);
        timer = undefined;
      }
    };
  });

  // 与显示一致地用向上取整的秒数判断提醒，避免还显示 11 秒时提前进入 10 秒提醒
  const remainingSeconds = $derived(mounted ? Math.ceil(remaining / 1_000) : null);
  const reminderColor = $derived(
    remainingSeconds === null
      ? undefined
      : resolveCountdownReminderColor(
          remainingSeconds,
          reminder === true ? DEFAULT_COUNTDOWN_REMINDERS : reminder || [],
        ),
  );

  const shaking = $derived(
    remainingSeconds !== null && remainingSeconds > 0 && remainingSeconds <= shakeOptions.seconds,
  );
  const urgent = $derived(
    remainingSeconds !== null && shaking && remainingSeconds <= shakeOptions.urgentSeconds,
  );

  // 抖动是无限循环动画：离屏或页面在后台时暂停，避免白烧 CPU。
  // 不支持的旧环境退化为「一直播放」，不报错。
  $effect(() => {
    const element = rootEl;
    const activeShake = shaking;
    if (!element || !activeShake) return;

    let inView = typeof IntersectionObserver === 'undefined';
    const sync = () => {
      motionVisible = inView && !document.hidden;
    };

    const observer =
      typeof IntersectionObserver === 'undefined'
        ? undefined
        : new IntersectionObserver(([entry]) => {
            inView = entry?.isIntersecting ?? false;
            sync();
          });

    observer?.observe(element);
    document.addEventListener('visibilitychange', sync);
    sync();

    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  });

  const parts = $derived(parseCountdownFormat(format));
  const digits = $derived(splitCountdownSeconds(remainingSeconds ?? 0, format));
  const placeholder = $derived(countdownPlaceholder(format));

  // 读屏文本：滚动数字条对辅助技术隐藏，用完整格式化串代替
  const readable = $derived(
    mounted
      ? parts.map((part) => (part.kind === 'token' ? digits[part.token] : part.text)).join('')
      : placeholder,
  );

  const rootClass = $derived(
    cx(
      'animal-countdown',
      `animal-countdown--${size}`,
      `animal-countdown--${variant}`,
      className,
      klass,
    ),
  );

  const rootStyle = $derived.by(() => {
    const chunks: string[] = [];
    if (style) chunks.push(style);
    if (reminderColor) chunks.push(`--animal-countdown-reminder-color:${reminderColor}`);
    chunks.push(
      `--countdown-shake-duration:${shakeOptions.duration}ms`,
      `--countdown-shake-distance:${shakeOptions.distance}px`,
      `--countdown-shake-angle:${shakeOptions.rotation}deg`,
      `--countdown-urgent-duration:${shakeOptions.urgentDuration}ms`,
      `--countdown-urgent-distance:${shakeOptions.urgentDistance}px`,
      `--countdown-urgent-angle:${shakeOptions.urgentRotation}deg`,
      `--countdown-shake-easing:${shakeOptions.easing}`,
    );
    return chunks.join(';');
  });

  const isColon = (text: string) => /[:：]/.test(text);
</script>

<div
  {...rest}
  bind:this={rootEl}
  data-part="root"
  class={rootClass}
  style={rootStyle}
  data-bordered={bordered ? '' : undefined}
  data-reminding={reminderColor ? '' : undefined}
  data-shaking={shaking ? '' : undefined}
  data-urgent={urgent ? '' : undefined}
  role="timer"
  aria-live="off"
>
  {#if prefix !== undefined}
    <span data-part="prefix" class="animal-countdown__prefix">
      {#if typeof prefix === 'string'}
        {prefix}
      {:else}
        {@render prefix()}
      {/if}
    </span>
  {/if}

  <span
    data-part="group"
    class="animal-countdown__group"
    aria-hidden="true"
    style={shaking
      ? `animation-play-state:${motionVisible ? 'running' : 'paused'}`
      : undefined}
  >
    {#if mounted}
      {#each parts as part, index (index)}
        {#if part.kind === 'token'}
          <span data-part="unit" class="animal-countdown__unit">
            {#each digits[part.token].split('') as digit, digitIndex (digitIndex)}
              <DigitRoll {digit} />
            {/each}
          </span>
        {:else}
          <span
            data-part={isColon(part.text) ? 'colon' : 'sep'}
            class={isColon(part.text)
              ? 'animal-countdown__colon'
              : 'animal-countdown__sep'}
          >
            {part.text}
          </span>
        {/if}
      {/each}
    {:else}
      {placeholder}
    {/if}
  </span>

  <span data-part="srOnly" class="animal-countdown__sr-only">{readable}</span>
</div>

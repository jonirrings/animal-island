import {
  countdownPlaceholder,
  parseCountdownFormat,
  resolveCountdownReminderColor,
  resolveCountdownShake,
  splitCountdownSeconds,
  DEFAULT_COUNTDOWN_REMINDERS,
  type CountdownShakeOptions,
  type CountdownToken,
  type CountdownReminderRule,
} from '@animal-island/core';
import { For, Show, createEffect, createMemo, createSignal, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

export type CountdownSize = 'small' | 'middle' | 'large';
export type CountdownVariant = 'default' | 'island';

export type { CountdownReminderRule, CountdownShakeOptions };

export interface CountdownProps
  extends Omit<
    JSX.HTMLAttributes<HTMLDivElement>,
    'class' | 'children' | 'onChange' | 'prefix' | 'style'
  > {
  /** 结束时刻，时间戳或 Date */
  value: number | Date;
  /** 输出模板，支持 DD / HH / mm / ss 与任意字面量，默认 `HH:mm:ss` */
  format?: string;
  /** 倒计时前的说明内容 */
  prefix?: JSX.Element;
  /** 尺寸 */
  size?: CountdownSize;
  /** 外观 */
  variant?: CountdownVariant;
  /** 数字块是否带边框 */
  bordered?: boolean;
  /** 提醒配色：true 用内置规则，数组完全替换 */
  reminder?: boolean | readonly CountdownReminderRule[];
  /** 抖动提醒：true / 秒数 / 自定义参数 */
  shake?: boolean | number | CountdownShakeOptions;
  /** 剩余毫秒变化时触发 */
  onChange?: (remaining: number) => void;
  /** 归零时触发一次 */
  onFinish?: () => void;
  /** 使用方类名，追加在内置类名之后 */
  class?: string;
  /** 内联样式 */
  style?: JSX.CSSProperties;
}

const DIGIT_FACES = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;
const DIGIT_STRIP_FACES = [...DIGIT_FACES, ...DIGIT_FACES];

const toTimestamp = (value: number | Date) => (value instanceof Date ? value.getTime() : value);

/**
 * 单个数字位：20 面纵向数字条（0-9 两轮），靠 translateY 滚到当前数字。
 *
 * 所有变化都向下滚动（新数字从顶部进入）。到 0 后回绕时先瞬移到下一循环的
 * 同数字位置（视觉无变化），再继续向下滚，保证方向永远一致。
 */
function DigitRoll(props: { digit: string }): JSX.Element {
  let strip: HTMLSpanElement | undefined;

  // pos 是 20 面数字条上的索引，pos % 10 即显示的数字。
  // 初值不在这里读 props（组件体不是追踪作用域），交给首次 effect 用数字初值定位。
  let pos = 0;
  let prev: string | undefined;

  createEffect(
    () => props.digit,
    (digit) => {
      if (!strip) return;

      if (prev === undefined) {
        prev = digit;
        pos = Number(digit);
        strip.style.transform = `translateY(-${pos * 5}%)`;
        return;
      }

      const previous = Number(prev);
      const next = Number(digit);
      prev = digit;
      if (previous === next) return;

      // 向下滚动的步数：减 1 走 1 步，0→9 回绕也走 1 步
      const delta = (previous - next + 10) % 10;
      let from = pos;
      let target = from - delta;

      if (target < 0) {
        // 跨循环回绕：先关过渡瞬移到同数字的下一循环位置，再向下滚
        from += 10;
        target = from - delta;
        strip.style.transition = 'none';
        strip.style.transform = `translateY(-${from * 5}%)`;
        void strip.offsetHeight; // 强制回流，让瞬移先生效
        strip.style.transition = '';
      }

      pos = target;
      strip.style.transform = `translateY(-${target * 5}%)`;
    },
  );

  return (
    <span data-part="digitCell" class="animal-countdown__digit-cell">
      <span
        ref={(element) => {
          strip = element;
        }}
        data-part="digitStrip"
        class="animal-countdown__digit-strip"
        style={{ transform: 'translateY(0%)' }}
      >
        <For each={DIGIT_STRIP_FACES}>
          {(face) => (
            <span data-part="digitFace" class="animal-countdown__digit-face">
              {face}
            </span>
          )}
        </For>
      </span>
    </span>
  );
}

/**
 * Countdown —— L1（tools/contracts/contracts/countdown.ts）。
 *
 * 首帧渲染与格式等宽的 `--` 占位串，挂载后再写入真实剩余时间：
 * 服务端与客户端 `Date.now()` 必然不同，直接输出会触发水合不一致。
 */
export function Countdown(props: CountdownProps): JSX.Element {
  const rest = omit(
    props,
    'value',
    'format',
    'prefix',
    'size',
    'variant',
    'bordered',
    'reminder',
    'shake',
    'onChange',
    'onFinish',
    'class',
    'style',
  );

  const deadline = createMemo(() => toTimestamp(props.value));
  const format = createMemo(() => props.format ?? 'HH:mm:ss');

  const [remaining, setRemaining] = createSignal(0);
  const [mounted, setMounted] = createSignal(false);
  const [motionVisible, setMotionVisible] = createSignal(false);
  const [rootEl, setRootEl] = createSignal<HTMLDivElement>();

  createEffect(
    () => deadline(),
    (target) => {
      let finished = false;
      let timer: number | undefined;

      const update = () => {
        const next = Math.max(0, target - Date.now());
        setRemaining(next);
        props.onChange?.(next);

        if (next === 0) {
          if (!finished) {
            finished = true;
            props.onFinish?.();
          }
          // 归零后停表，避免空转
          if (timer !== undefined) {
            window.clearInterval(timer);
            timer = undefined;
          }
        }
        return next;
      };

      setMounted(true);
      if (update() > 0) timer = window.setInterval(update, 250);

      return () => {
        if (timer !== undefined) window.clearInterval(timer);
      };
    },
  );

  // 与显示一致地用向上取整的秒数判断提醒，避免还显示 11 秒时提前进入 10 秒提醒
  const remainingSeconds = createMemo(() => (mounted() ? Math.ceil(remaining() / 1_000) : null));

  const shakeOptions = createMemo(() => resolveCountdownShake(props.shake ?? false));

  const reminderColor = createMemo(() => {
    const seconds = remainingSeconds();
    if (seconds === null) return undefined;
    return resolveCountdownReminderColor(
      seconds,
      props.reminder === true ? DEFAULT_COUNTDOWN_REMINDERS : (props.reminder || []),
    );
  });

  const shaking = createMemo(() => {
    const seconds = remainingSeconds();
    return seconds !== null && seconds > 0 && seconds <= shakeOptions().seconds;
  });

  const urgent = createMemo(() => {
    const seconds = remainingSeconds();
    return seconds !== null && shaking() && seconds <= shakeOptions().urgentSeconds;
  });

  // 抖动是无限循环动画：离屏或页面在后台时暂停，避免白烧 CPU。
  // 不支持的旧环境退化为「一直播放」，不报错。
  createEffect(
    () => [rootEl(), shaking()] as const,
    ([element, isShaking]) => {
      if (!element || !isShaking) {
        setMotionVisible(false);
        return;
      }

      let inView = typeof IntersectionObserver === 'undefined';
      const sync = () => setMotionVisible(inView && !document.hidden);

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
    },
  );

  const parts = createMemo(() => parseCountdownFormat(format()));
  const digits = createMemo(() => splitCountdownSeconds(remainingSeconds() ?? 0, format()));
  const placeholder = createMemo(() => countdownPlaceholder(format()));

  // 读屏文本：滚动数字条对辅助技术隐藏，用完整格式化串代替
  const readable = createMemo(() => {
    if (!mounted()) return placeholder();
    return parts()
      .map((part) => (part.kind === 'token' ? digits()[part.token] : part.text))
      .join('');
  });

  const rootClass = createMemo(() =>
    [
      'animal-countdown',
      `animal-countdown--${props.size ?? 'middle'}`,
      `animal-countdown--${props.variant ?? 'default'}`,
      props.class ?? '',
    ]
      .filter(Boolean)
      .join(' '),
  );

  const rootStyle = createMemo<JSX.CSSProperties>(() => {
    const options = shakeOptions();
    return {
      ...props.style,
      '--animal-countdown-reminder-color': reminderColor(),
      '--countdown-shake-duration': `${options.duration}ms`,
      '--countdown-shake-distance': `${options.distance}px`,
      '--countdown-shake-angle': `${options.rotation}deg`,
      '--countdown-urgent-duration': `${options.urgentDuration}ms`,
      '--countdown-urgent-distance': `${options.urgentDistance}px`,
      '--countdown-urgent-angle': `${options.urgentRotation}deg`,
      '--countdown-shake-easing': options.easing,
    };
  });

  const groupStyle = createMemo<JSX.CSSProperties | undefined>(() =>
    shaking()
      ? { 'animation-play-state': motionVisible() ? 'running' : 'paused' }
      : undefined,
  );

  const tokenDigits = (token: CountdownToken) => digits()[token].split('');

  return (
    <div
      {...rest}
      ref={setRootEl}
      data-part="root"
      class={rootClass()}
      style={rootStyle()}
      data-bordered={props.bordered ? '' : undefined}
      data-reminding={reminderColor() ? '' : undefined}
      data-shaking={shaking() ? '' : undefined}
      data-urgent={urgent() ? '' : undefined}
      role="timer"
      aria-live="off"
    >
      <Show when={props.prefix !== undefined}>
        <span data-part="prefix" class="animal-countdown__prefix">
          {props.prefix}
        </span>
      </Show>

      <span
        data-part="group"
        class="animal-countdown__group"
        aria-hidden="true"
        style={groupStyle()}
      >
        <Show when={mounted()} fallback={placeholder()}>
          <For each={parts()}>
            {(part) =>
              part.kind === 'token' ? (
                <span data-part="unit" class="animal-countdown__unit">
                  <For each={tokenDigits(part.token)} keyed={false}>
                    {(digit) => <DigitRoll digit={digit()} />}
                  </For>
                </span>
              ) : (
                <span
                  data-part={/[:：]/.test(part.text) ? 'colon' : 'sep'}
                  class={
                    /[:：]/.test(part.text)
                      ? 'animal-countdown__colon'
                      : 'animal-countdown__sep'
                  }
                >
                  {part.text}
                </span>
              )
            }
          </For>
        </Show>
      </span>

      <span data-part="srOnly" class="animal-countdown__sr-only">
        {readable()}
      </span>
    </div>
  );
}

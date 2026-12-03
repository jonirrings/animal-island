'use client';

import {
  countdownPlaceholder,
  parseCountdownFormat,
  resolveCountdownReminderColor,
  resolveCountdownShake,
  splitCountdownSeconds,
  DEFAULT_COUNTDOWN_REMINDERS,
  type CountdownShakeOptions,
  type CountdownToken,
} from '@animal-island/core';
import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactNode,
} from 'react';

import { cx } from '../internal/attrs.js';

export type CountdownSize = 'small' | 'middle' | 'large';
export type CountdownVariant = 'default' | 'island';

export interface CountdownReminderRule {
  /** 剩余秒数小于等于此值时生效；多条命中时取阈值最小的 */
  seconds: number;
  /** 提醒色，支持任意 CSS 颜色或变量 */
  color: string;
}

export type { CountdownShakeOptions };

export interface CountdownProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange' | 'prefix' | 'children'> {
  /** 结束时刻，时间戳或 Date */
  value: number | Date;
  /** 输出模板，支持 DD / HH / mm / ss 与任意字面量，默认 `HH:mm:ss` */
  format?: string;
  /** 倒计时前的说明内容 */
  prefix?: ReactNode;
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
}

const DIGIT_FACES = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

const toTimestamp = (value: number | Date) => (value instanceof Date ? value.getTime() : value);

/**
 * 单个数字位：20 面纵向数字条（0-9 两轮），靠 translateY 滚到当前数字。
 *
 * 所有变化都向下滚动（新数字从顶部进入）。到 0 后回绕时先瞬移到下一循环的
 * 同数字位置（视觉无变化），再继续向下滚，保证方向永远一致。
 */
function DigitRoll({ digit }: { digit: string }) {
  const stripRef = useRef<HTMLSpanElement>(null);
  // pos 是 20 面数字条上的索引，pos % 10 即显示的数字
  const posRef = useRef(Number(digit));
  const prevRef = useRef(digit);

  useEffect(() => {
    const element = stripRef.current;
    if (!element) return;

    const prev = Number(prevRef.current);
    const next = Number(digit);
    prevRef.current = digit;
    if (prev === next) return;

    // 向下滚动的步数：减 1 走 1 步，0→9 回绕也走 1 步
    const delta = (prev - next + 10) % 10;
    let from = posRef.current;
    let target = from - delta;

    if (target < 0) {
      // 跨循环回绕：先关过渡瞬移到同数字的下一循环位置，再向下滚
      from += 10;
      target = from - delta;
      element.style.transition = 'none';
      element.style.transform = `translateY(-${from * 5}%)`;
      void element.offsetHeight; // 强制回流，让瞬移先生效
      element.style.transition = '';
    }

    posRef.current = target;
    element.style.transform = `translateY(-${target * 5}%)`;
  }, [digit]);

  return (
    <span data-part="digitCell" className="animal-countdown__digit-cell">
      <span
        ref={stripRef}
        data-part="digitStrip"
        className="animal-countdown__digit-strip"
        style={{ transform: `translateY(-${posRef.current * 5}%)` }}
      >
        {[...DIGIT_FACES, ...DIGIT_FACES].map((face, index) => (
          <span key={index} data-part="digitFace" className="animal-countdown__digit-face">
            {face}
          </span>
        ))}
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
export function Countdown({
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
  style,
  ...rest
}: CountdownProps) {
  const deadline = toTimestamp(value);

  const [remaining, setRemaining] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [motionVisible, setMotionVisible] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const finishedRef = useRef(false);
  const onChangeRef = useRef(onChange);
  const onFinishRef = useRef(onFinish);

  onChangeRef.current = onChange;
  onFinishRef.current = onFinish;

  const shakeOptions = resolveCountdownShake(shake);

  useEffect(() => {
    setMounted(true);
    finishedRef.current = false;
    let timer: ReturnType<typeof setInterval> | undefined;

    const update = () => {
      const next = Math.max(0, deadline - Date.now());
      setRemaining(next);
      onChangeRef.current?.(next);

      if (next === 0) {
        if (!finishedRef.current) {
          finishedRef.current = true;
          onFinishRef.current?.();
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
      if (timer !== undefined) clearInterval(timer);
    };
  }, [deadline]);

  // 与显示一致地用向上取整的秒数判断提醒，避免还显示 11 秒时提前进入 10 秒提醒
  const remainingSeconds = mounted ? Math.ceil(remaining / 1_000) : null;
  const reminderColor =
    remainingSeconds === null
      ? undefined
      : resolveCountdownReminderColor(
          remainingSeconds,
          reminder === true ? DEFAULT_COUNTDOWN_REMINDERS : (reminder || []),
        );

  const shaking =
    remainingSeconds !== null && remainingSeconds > 0 && remainingSeconds <= shakeOptions.seconds;
  const urgent = remainingSeconds !== null && shaking && remainingSeconds <= shakeOptions.urgentSeconds;

  // 抖动是无限循环动画：离屏或页面在后台时暂停，避免白烧 CPU。
  // 不支持的旧环境退化为「一直播放」，不报错。
  useEffect(() => {
    const element = rootRef.current;
    if (!element || !shaking) return;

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
  }, [shaking]);

  const parts = parseCountdownFormat(format);
  const digits = splitCountdownSeconds(remainingSeconds ?? 0, format);
  const placeholder = countdownPlaceholder(format);

  // 读屏文本：滚动数字条对辅助技术隐藏，用完整格式化串代替
  const readable = mounted
    ? parts.map((part) => (part.kind === 'token' ? digits[part.token] : part.text)).join('')
    : placeholder;

  const rootStyle: CSSProperties = {
    ...style,
    '--animal-countdown-reminder-color': reminderColor,
    '--countdown-shake-duration': `${shakeOptions.duration}ms`,
    '--countdown-shake-distance': `${shakeOptions.distance}px`,
    '--countdown-shake-angle': `${shakeOptions.rotation}deg`,
    '--countdown-urgent-duration': `${shakeOptions.urgentDuration}ms`,
    '--countdown-urgent-distance': `${shakeOptions.urgentDistance}px`,
    '--countdown-urgent-angle': `${shakeOptions.urgentRotation}deg`,
    '--countdown-shake-easing': shakeOptions.easing,
  } as CSSProperties;

  return (
    <div
      {...rest}
      ref={rootRef}
      data-part="root"
      className={cx(
        'animal-countdown',
        `animal-countdown--${size}`,
        `animal-countdown--${variant}`,
        className,
      )}
      style={rootStyle}
      data-bordered={bordered ? '' : undefined}
      data-reminding={reminderColor ? '' : undefined}
      data-shaking={shaking ? '' : undefined}
      data-urgent={urgent ? '' : undefined}
      role="timer"
      aria-live="off"
    >
      {prefix !== undefined && (
        <span data-part="prefix" className="animal-countdown__prefix">
          {prefix}
        </span>
      )}

      <span
        data-part="group"
        className="animal-countdown__group"
        aria-hidden="true"
        style={shaking ? { animationPlayState: motionVisible ? 'running' : 'paused' } : undefined}
      >
        {mounted
          ? parts.map((part, index) =>
              part.kind === 'token' ? (
                <span
                  key={`${part.token}-${index}`}
                  data-part="unit"
                  className="animal-countdown__unit"
                >
                  {digits[part.token as CountdownToken]
                    .split('')
                    .map((digit, digitIndex) => (
                      <DigitRoll key={`${part.token}-${digitIndex}`} digit={digit} />
                    ))}
                </span>
              ) : (
                <span
                  key={`sep-${index}`}
                  data-part={/[:：]/.test(part.text) ? 'colon' : 'sep'}
                  className={
                    /[:：]/.test(part.text)
                      ? 'animal-countdown__colon'
                      : 'animal-countdown__sep'
                  }
                >
                  {part.text}
                </span>
              ),
            )
          : placeholder}
      </span>

      <span data-part="srOnly" className="animal-countdown__sr-only">
        {readable}
      </span>
    </div>
  );
}

Countdown.displayName = 'Countdown';

'use client';

import {
  decimalCount,
  formatCount,
  resolveCountUpEasing,
  type CountUpEasing,
  type CountUpEasingFunction,
} from '@animal-island/core';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from 'react';

import { cx } from '../internal/attrs.js';

export type CountUpSize = 'small' | 'middle' | 'large';
export type CountUpVariant = 'default' | 'island';

export type { CountUpEasing, CountUpEasingFunction };

/** onComplete 的返回值：带 `shouldRepeat` 可在 delay 秒后自动重播。 */
export interface CountUpCompleteResult {
  /** 是否重播动画 */
  shouldRepeat?: boolean;
  /** 重播前的等待时间（秒），默认 0 */
  delay?: number;
  /** 重播时的起始值，默认回到 start */
  newStartAt?: number;
}

export interface CountUpCelebrateOptions {
  /** 贴纸文案；不传则不渲染贴纸 */
  text?: ReactNode;
}

export interface CountUpRenderState {
  /** 当前展示值 */
  value: number;
  /** 重置到起始值并重新播放 */
  reset: (newStartAt?: number) => void;
}

export interface CountUpProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'prefix' | 'children'> {
  /** 起始值，默认 0 */
  start?: number;
  /** 目标值 */
  end: number;
  /** 动画时长（秒），0 表示直接到位 */
  duration?: number;
  /** 是否开始计数；改回 false 会暂停并保留当前值 */
  isCounting?: boolean;
  /** 小数位数，缺省取 start / end 中较大的那个 */
  decimalPlaces?: number;
  /** 小数点符号，默认 `.` */
  decimalSeparator?: string;
  /** 千分位符号，默认不分组 */
  thousandsSeparator?: string;
  /** 缓动曲线，默认 `easeOutCubic` */
  easing?: CountUpEasing;
  /** 完全接管数字格式化，优先级高于三个格式化成因 */
  formatter?: (value: number) => ReactNode;
  /** 展示值刷新间隔（秒），0 表示每帧刷新 */
  updateInterval?: number;
  /** 数字前缀 */
  prefix?: ReactNode;
  /** 数字后缀 */
  suffix?: ReactNode;
  /** 尺寸 */
  size?: CountUpSize;
  /** 外观 */
  variant?: CountUpVariant;
  /** 数字块是否带边框 */
  bordered?: boolean;
  /** 结束后的庆祝动效 */
  celebrate?: boolean | CountUpCelebrateOptions;
  /** 展示值每次变化时触发 */
  onUpdate?: (value: number) => void;
  /** 计数结束时触发，可返回重播配置 */
  onComplete?: (elapsedTime: number) => void | CountUpCompleteResult;
  /** 渲染函数，收到 { value, reset }，可完全接管数字渲染 */
  children?: (state: CountUpRenderState) => ReactNode;
}

/** 庆祝动效的总时长（ms），略大于 CSS 动画时长，用于自动摘掉状态以便下次重播。 */
const CELEBRATE_DURATION = 900;

/**
 * CountUp —— L1（tools/contracts/contracts/count-up.ts）。
 *
 * 用 rAF 推进一条线性时间轴，再把缓动后的进度插值到 [start, end]。
 * 只在格式化文案真正变化时提交渲染：长时长动画因此不会每帧重建 DOM。
 */
export function CountUp({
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
  ...rest
}: CountUpProps) {
  const places = decimalPlaces ?? Math.max(decimalCount(start), decimalCount(end));

  const [display, setDisplay] = useState(start);
  const [counting, setCounting] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  /** 递增即重启动画：reset 与 onComplete 的重播都靠它触发主 effect */
  const [runToken, setRunToken] = useState(0);

  const frameRef = useRef<number | null>(null);
  const repeatTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const celebrateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const elapsedRef = useRef(0);
  const lastTimestampRef = useRef<number | null>(null);
  const completedRef = useRef(false);
  const pendingStartRef = useRef<number | undefined>(undefined);
  /** 上一次真正渲染出来的文案，用于跳过文案没变的帧 */
  const formattedRef = useRef<string | null>(null);
  /** 已生效的 起始值|目标值|时长 组合，变化即重新开始 */
  const targetRef = useRef(`${start}|${end}|${duration}`);
  const tokenRef = useRef(0);

  // 动画循环里要读最新值，放 ref 避免回调引用变化导致动效重启
  const formatRef = useRef<(value: number) => ReactNode>(() => null);
  const easingRef = useRef(easing);
  const updateIntervalRef = useRef(updateInterval);
  const onUpdateRef = useRef(onUpdate);
  const onCompleteRef = useRef(onComplete);
  const celebrateRef = useRef(celebrate);

  formatRef.current = (value) =>
    formatter
      ? formatter(value)
      : formatCount(value, { decimalPlaces: places, decimalSeparator, thousandsSeparator });
  easingRef.current = easing;
  updateIntervalRef.current = updateInterval;
  onUpdateRef.current = onUpdate;
  onCompleteRef.current = onComplete;
  celebrateRef.current = celebrate;

  useEffect(() => {
    const clearFrame = () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    };
    const clearRepeat = () => {
      if (repeatTimerRef.current !== null) {
        clearTimeout(repeatTimerRef.current);
        repeatTimerRef.current = null;
      }
    };

    /** 只在渲染文案真的变化时 setState */
    const commit = (next: number, force = false) => {
      const rendered = formatRef.current(next);
      const key = typeof rendered === 'string' || typeof rendered === 'number' ? String(rendered) : null;
      if (!force && key !== null && key === formattedRef.current) return;
      formattedRef.current = key;
      setDisplay(next);
    };

    const finish = (elapsedMs: number) => {
      completedRef.current = true;
      lastTimestampRef.current = null;
      setCounting(false);
      commit(end, true);

      if (celebrateRef.current) {
        setCelebrating(true);
        if (celebrateTimerRef.current !== null) clearTimeout(celebrateTimerRef.current);
        celebrateTimerRef.current = setTimeout(() => {
          celebrateTimerRef.current = null;
          setCelebrating(false);
        }, CELEBRATE_DURATION);
      }

      const result = onCompleteRef.current?.(elapsedMs / 1_000);
      if (result && result.shouldRepeat) {
        clearRepeat();
        repeatTimerRef.current = setTimeout(
          () => {
            repeatTimerRef.current = null;
            pendingStartRef.current = result.newStartAt;
            setRunToken((token) => token + 1);
          },
          Math.max(0, result.delay ?? 0) * 1_000,
        );
      }
    };

    const totalMs = Math.max(0, duration) * 1_000;

    const step = (timestamp: number): void => {
      frameRef.current = null;
      // 首帧只记录时间基准，保证 elapsed 从 0 开始
      if (lastTimestampRef.current === null) {
        lastTimestampRef.current = timestamp;
        frameRef.current = requestAnimationFrame(step);
        return;
      }

      elapsedRef.current += timestamp - lastTimestampRef.current;
      lastTimestampRef.current = timestamp;

      const elapsed = elapsedRef.current;
      const intervalMs = Math.max(0, updateIntervalRef.current) * 1_000;
      // updateInterval > 0 时把时间轴量化，取值只在间隔边界变化
      const quantized = intervalMs > 0 ? Math.floor(elapsed / intervalMs) * intervalMs : elapsed;
      const done = elapsed >= totalMs;
      const progress = done ? 1 : Math.min(1, Math.max(0, quantized / totalMs));
      const next = done ? end : start + (end - start) * resolveCountUpEasing(easingRef.current)(progress);

      onUpdateRef.current?.(next);

      if (done) {
        finish(elapsed);
        return;
      }

      commit(next);
      frameRef.current = requestAnimationFrame(step);
    };

    // 起始值 / 目标值 / 时长变化时重播；reset 与重播通过 runToken 触发
    const target = `${start}|${end}|${duration}`;
    const restart = target !== targetRef.current || runToken !== tokenRef.current;
    const pendingStart = pendingStartRef.current;
    targetRef.current = target;
    tokenRef.current = runToken;

    if (restart) {
      elapsedRef.current = 0;
      lastTimestampRef.current = null;
      completedRef.current = false;
      setCelebrating(false);
      commit(typeof pendingStart === 'number' ? pendingStart : start, true);
    }
    pendingStartRef.current = undefined;

    if (!isCounting || completedRef.current) {
      setCounting(false);
      return undefined;
    }

    // 环境不支持 rAF（老浏览器 / 非可视化环境）时退化为静态展示，不抛错
    if (typeof requestAnimationFrame !== 'function' || typeof cancelAnimationFrame !== 'function') {
      setCounting(false);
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

    lastTimestampRef.current = null;
    setCounting(true);
    frameRef.current = requestAnimationFrame(step);

    return () => {
      clearFrame();
      clearRepeat();
    };
  }, [isCounting, start, end, duration, runToken]);

  useEffect(
    () => () => {
      if (celebrateTimerRef.current !== null) clearTimeout(celebrateTimerRef.current);
    },
    [],
  );

  const reset = useCallback((newStartAt?: number) => {
    pendingStartRef.current = newStartAt;
    setRunToken((token) => token + 1);
  }, []);

  const content =
    typeof children === 'function' ? children({ value: display, reset }) : formatRef.current(display);
  // 计数过程中不打扰读屏，静止后再播报最终值（走默认格式，不经过 formatter）
  const readable = counting
    ? ''
    : formatCount(display, { decimalPlaces: places, decimalSeparator, thousandsSeparator });
  const celebrateText = typeof celebrate === 'object' ? celebrate.text : undefined;

  return (
    <div
      {...rest}
      data-part="root"
      className={cx(
        'animal-count-up',
        `animal-count-up--${size}`,
        `animal-count-up--${variant}`,
        className,
      )}
      data-bordered={bordered ? '' : undefined}
      data-counting={counting ? '' : undefined}
      data-celebrating={celebrating ? '' : undefined}
      role="status"
    >
      <span data-part="plateWrap" className="animal-count-up__plate-wrap">
        {celebrating && (
          <span data-part="effects" className="animal-count-up__effects" aria-hidden="true">
            <span data-part="ring" className="animal-count-up__ring" />
            <span data-part="ring" className="animal-count-up__ring" />
            <span data-part="sparkles" className="animal-count-up__sparkles">
              <span data-part="sparkle" className="animal-count-up__sparkle" />
              <span data-part="sparkle" className="animal-count-up__sparkle" />
              <span data-part="sparkle" className="animal-count-up__sparkle" />
              <span data-part="sparkle" className="animal-count-up__sparkle" />
            </span>
            {celebrateText !== undefined && (
              <span data-part="badgeWrap" className="animal-count-up__badge-wrap">
                <span data-part="badge" className="animal-count-up__badge">
                  {celebrateText}
                </span>
              </span>
            )}
          </span>
        )}
        <span data-part="plate" className="animal-count-up__plate" aria-hidden="true">
          {prefix !== undefined && (
            <span data-part="affix" className="animal-count-up__affix">
              {prefix}
            </span>
          )}
          <span data-part="number" className="animal-count-up__number">
            {content}
          </span>
          {suffix !== undefined && (
            <span data-part="affix" className="animal-count-up__affix">
              {suffix}
            </span>
          )}
        </span>
      </span>
      <span data-part="srOnly" className="animal-count-up__sr-only">
        {readable}
      </span>
    </div>
  );
}

CountUp.displayName = 'CountUp';

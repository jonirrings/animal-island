import {
  decimalCount,
  formatCount,
  resolveCountUpEasing,
  type CountUpEasing,
  type CountUpEasingFunction,
} from '@animal-island/core';
import { Show, createEffect, createMemo, createSignal, omit, onSettled } from 'solid-js';
import type { JSX } from '@solidjs/web';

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
  text?: JSX.Element;
}

export interface CountUpRenderState {
  /** 当前展示值 */
  value: number;
  /** 重置到起始值并重新播放 */
  reset: (newStartAt?: number) => void;
}

export interface CountUpProps
  extends Omit<
    JSX.HTMLAttributes<HTMLDivElement>,
    'class' | 'children' | 'prefix' | 'style'
  > {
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
  formatter?: (value: number) => JSX.Element;
  /** 展示值刷新间隔（秒），0 表示每帧刷新 */
  updateInterval?: number;
  /** 数字前缀 */
  prefix?: JSX.Element;
  /** 数字后缀 */
  suffix?: JSX.Element;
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
  children?: (state: CountUpRenderState) => JSX.Element;
  /** 使用方类名，追加在内置类名之后 */
  class?: string;
  /** 内联样式 */
  style?: JSX.CSSProperties;
}

/** 庆祝动效的总时长（ms），略大于 CSS 动画时长，用于自动摘掉状态以便下次重播。 */
const CELEBRATE_DURATION = 900;

/**
 * CountUp —— L1（tools/contracts/contracts/count-up.ts）。
 *
 * 用 rAF 推进一条线性时间轴，再把缓动后的进度插值到 [start, end]。
 * 只在格式化文案真正变化时提交渲染：长时长动画因此不会每帧重建 DOM。
 */
export function CountUp(props: CountUpProps): JSX.Element {
  const rest = omit(
    props,
    'start',
    'end',
    'duration',
    'isCounting',
    'decimalPlaces',
    'decimalSeparator',
    'thousandsSeparator',
    'easing',
    'formatter',
    'updateInterval',
    'prefix',
    'suffix',
    'size',
    'variant',
    'bordered',
    'celebrate',
    'onUpdate',
    'onComplete',
    'children',
    'class',
    'style',
  );

  const start = () => props.start ?? 0;
  const end = () => props.end;
  const duration = () => props.duration ?? 2;
  const places = createMemo(() =>
    props.decimalPlaces ?? Math.max(decimalCount(start()), decimalCount(end())),
  );

  // 动画循环里读最新值，因此每次调用都从 props 取（Solid 的 props 是 getter）。
  const formatValue = (value: number): JSX.Element =>
    props.formatter
      ? props.formatter(value)
      : formatCount(value, {
          decimalPlaces: places(),
          decimalSeparator: props.decimalSeparator ?? '.',
          thousandsSeparator: props.thousandsSeparator ?? '',
        });

  const [display, setDisplay] = createSignal(start());
  const [counting, setCounting] = createSignal(false);
  const [celebrating, setCelebrating] = createSignal(false);
  /** 递增即重启动画：reset 与 onComplete 的重播都靠它触发主 effect */
  const [runToken, setRunToken] = createSignal(0);

  let frame: number | null = null;
  let repeatTimer: number | null = null;
  let celebrateTimer: number | null = null;
  let elapsed = 0;
  let lastTimestamp: number | null = null;
  let completed = false;
  let pendingStart: number | undefined;
  /** 上一次真正渲染出来的文案，用于跳过文案没变的帧 */
  let formatted: string | null = null;
  /**
   * 已生效的 起始值|目标值|时长 组合，变化即重新开始。
   * 初值留空：组件体不是追踪作用域，不在这里读 props（会触发 STRICT_READ_UNTRACKED）；
   * 首次 effect 一定走 restart 分支，顺带把展示值提交成 start。
   */
  let targetKey = '';
  let tokenValue = -1;

  const reset = (newStartAt?: number) => {
    pendingStart = newStartAt;
    setRunToken((token) => token + 1);
  };

  createEffect(
    () =>
      [
        props.isCounting === true,
        start(),
        // 格式化参数也在 compute 里读：apply 不是追踪作用域，
        // 直接读 memo（places）会触发 STRICT_READ_UNTRACKED。
        places(),
        props.formatter,
        props.decimalSeparator ?? '.',
        props.thousandsSeparator ?? '',
        end(),
        duration(),
        runToken(),
      ] as const,
    ([
      isCounting,
      from,
      decimals,
      formatter,
      decimalSeparator,
      thousandsSeparator,
      to,
      seconds,
      token,
    ]) => {
      /** 本轮回调内使用的格式化：参数都来自 compute，不再读响应式值 */
      const formatFrame = (value: number): JSX.Element =>
        formatter
          ? formatter(value)
          : formatCount(value, {
              decimalPlaces: decimals,
              decimalSeparator,
              thousandsSeparator,
            });

      const clearFrame = () => {
        if (frame !== null) {
          cancelAnimationFrame(frame);
          frame = null;
        }
      };
      const clearRepeat = () => {
        if (repeatTimer !== null) {
          window.clearTimeout(repeatTimer);
          repeatTimer = null;
        }
      };

      /** 只在渲染文案真的变化时提交渲染 */
      const commit = (next: number, force = false) => {
        const rendered = formatFrame(next);
        const key =
          typeof rendered === 'string' || typeof rendered === 'number'
            ? String(rendered)
            : null;
        if (!force && key !== null && key === formatted) return;
        formatted = key;
        setDisplay(next);
      };

      const finish = (elapsedMs: number) => {
        completed = true;
        lastTimestamp = null;
        setCounting(false);
        commit(to, true);

        if (props.celebrate) {
          setCelebrating(true);
          if (celebrateTimer !== null) window.clearTimeout(celebrateTimer);
          celebrateTimer = window.setTimeout(() => {
            celebrateTimer = null;
            setCelebrating(false);
          }, CELEBRATE_DURATION);
        }

        const result = props.onComplete?.(elapsedMs / 1_000);
        if (result && result.shouldRepeat) {
          clearRepeat();
          repeatTimer = window.setTimeout(
            () => {
              repeatTimer = null;
              pendingStart = result.newStartAt;
              setRunToken((value) => value + 1);
            },
            Math.max(0, result.delay ?? 0) * 1_000,
          );
        }
      };

      const totalMs = Math.max(0, seconds) * 1_000;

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

        const intervalMs = Math.max(0, props.updateInterval ?? 0) * 1_000;
        // updateInterval > 0 时把时间轴量化，取值只在间隔边界变化
        const quantized = intervalMs > 0 ? Math.floor(elapsed / intervalMs) * intervalMs : elapsed;
        const done = elapsed >= totalMs;
        const progress = done ? 1 : Math.min(1, Math.max(0, quantized / totalMs));
        const next = done
          ? to
          : from + (to - from) * resolveCountUpEasing(props.easing ?? 'easeOutCubic')(progress);

        props.onUpdate?.(next);

        if (done) {
          finish(elapsed);
          return;
        }

        commit(next);
        frame = requestAnimationFrame(step);
      };

      // 起始值 / 目标值 / 时长变化时重播；reset 与重播通过 runToken 触发
      const target = `${from}|${to}|${seconds}`;
      const restart = target !== targetKey || token !== tokenValue;
      const pending = pendingStart;
      targetKey = target;
      tokenValue = token;

      if (restart) {
        elapsed = 0;
        lastTimestamp = null;
        completed = false;
        setCelebrating(false);
        commit(typeof pending === 'number' ? pending : from, true);
      }
      pendingStart = undefined;

      if (!isCounting || completed) {
        setCounting(false);
        return;
      }

      // 环境不支持 rAF（老浏览器 / 非可视化环境）时退化为静态展示，不抛错
      if (typeof requestAnimationFrame !== 'function' || typeof cancelAnimationFrame !== 'function') {
        setCounting(false);
        return;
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
      setCounting(true);
      frame = requestAnimationFrame(step);

      return () => {
        clearFrame();
        clearRepeat();
      };
    },
  );

  // 卸载时清掉庆祝计时器
  onSettled(
    () => () => {
      if (celebrateTimer !== null) window.clearTimeout(celebrateTimer);
    },
  );

  const content = (): JSX.Element => {
    const value = display();
    return typeof props.children === 'function'
      ? props.children({ value, reset })
      : formatValue(value);
  };

  // 计数过程中不打扰读屏，静止后再播报最终值（走默认格式，不经过 formatter）
  const readable = createMemo(() =>
    counting()
      ? ''
      : formatCount(display(), {
          decimalPlaces: places(),
          decimalSeparator: props.decimalSeparator ?? '.',
          thousandsSeparator: props.thousandsSeparator ?? '',
        }),
  );

  const celebrateText = () =>
    typeof props.celebrate === 'object' ? props.celebrate.text : undefined;

  const rootClass = createMemo(() =>
    [
      'animal-count-up',
      `animal-count-up--${props.size ?? 'middle'}`,
      `animal-count-up--${props.variant ?? 'default'}`,
      props.class ?? '',
    ]
      .filter(Boolean)
      .join(' '),
  );

  return (
    <div
      {...rest}
      data-part="root"
      class={rootClass()}
      style={props.style}
      data-bordered={props.bordered ? '' : undefined}
      data-counting={counting() ? '' : undefined}
      data-celebrating={celebrating() ? '' : undefined}
      role="status"
    >
      <span data-part="plateWrap" class="animal-count-up__plate-wrap">
        <Show when={celebrating()}>
          <span data-part="effects" class="animal-count-up__effects" aria-hidden="true">
            <span data-part="ring" class="animal-count-up__ring" />
            <span data-part="ring" class="animal-count-up__ring" />
            <span data-part="sparkles" class="animal-count-up__sparkles">
              <span data-part="sparkle" class="animal-count-up__sparkle" />
              <span data-part="sparkle" class="animal-count-up__sparkle" />
              <span data-part="sparkle" class="animal-count-up__sparkle" />
              <span data-part="sparkle" class="animal-count-up__sparkle" />
            </span>
            <Show when={celebrateText() !== undefined}>
              <span data-part="badgeWrap" class="animal-count-up__badge-wrap">
                <span data-part="badge" class="animal-count-up__badge">
                  {celebrateText()}
                </span>
              </span>
            </Show>
          </span>
        </Show>
        <span data-part="plate" class="animal-count-up__plate" aria-hidden="true">
          <Show when={props.prefix !== undefined}>
            <span data-part="affix" class="animal-count-up__affix">
              {props.prefix}
            </span>
          </Show>
          <span data-part="number" class="animal-count-up__number">
            {content()}
          </span>
          <Show when={props.suffix !== undefined}>
            <span data-part="affix" class="animal-count-up__affix">
              {props.suffix}
            </span>
          </Show>
        </span>
      </span>
      <span data-part="srOnly" class="animal-count-up__sr-only">
        {readable()}
      </span>
    </div>
  );
}

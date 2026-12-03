import { createSnowflakes } from '@animal-island/core';
import { For, Show, createEffect, createMemo, createSignal, omit, onSettled } from 'solid-js';
import type { JSX } from '@solidjs/web';

export type LoadingType = 'snow' | 'circle';

export interface LoadingProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'children' | 'style'> {
  /** 加载屏形态，默认 `snow`（全屏落雪）；`circle` 为帆船 + 圆形扩散 */
  type?: LoadingType;
  /** 是否显示；改回 `false` 时按 `fadeDuration` 渐变消失 */
  active?: boolean;
  /** `circle` 形态下是否渲染帆船，`false` 时只留遮罩 */
  showBoat?: boolean;
  /** 中央提示文字；不传时只给读屏保留「加载中」 */
  tip?: JSX.Element;
  /** 延迟显示（毫秒），避免加载过快时闪一下；0 表示立即显示 */
  delay?: number;
  /** 渐变消失时长（秒）；`circle` 形态下同时是圆形扩散的时长 */
  fadeDuration?: number;
  /** 全屏层级，默认 3000 */
  zIndex?: number;
  /** 使用方类名，追加在内置类名之后 */
  class?: string;
  /** 内联样式 */
  style?: JSX.CSSProperties;
}

const FLAKE_COUNT = 50;

/**
 * 雪花参数在模块作用域算一次。
 *
 * `createSnowflakes` 用固定种子，所以结果确定：服务端与客户端一致，
 * 多个 Loading 实例共享同一组参数也不会出现「同屏两种雪」。
 */
const FLAKES = createSnowflakes(FLAKE_COUNT);

/** 帆船：船身整体缩小，缩放支点取船底中心，船底留在原处、水面不动。 */
const BOAT_PIVOT_X = 24;
const BOAT_PIVOT_Y = 39.32;
const BOAT_SCALE = 0.8;

const WAVE_PATH =
  'M4.85 43.15 C 8.68 41.24 10.59 45.07 14.42 43.15 C 18.25 41.24 20.17 45.07 24 43.15 ' +
  'C 27.83 41.24 29.75 45.07 33.58 43.15 C 37.41 41.24 39.32 45.07 43.15 43.15';

/**
 * 波浪路径横跨 4.85 → 43.15，4 段等长（每段 9.575），整周期 38.3。
 * 把整条平移 -4.85 让第 0 份从画布原点开始，再按整周期铺开。
 */
const WAVE_TILE = 38.3;
const WAVE_OFFSETS = [-2, -1, 0, 1].map((index) => -4.85 + index * WAVE_TILE);

/** 露出的波浪只取中间 3 个周期（28.74 单位），用嵌套 `<svg>` 硬切，不做渐变淡出。 */
const WAVE_WINDOW_X = 9.63;
const WAVE_WINDOW_W = 28.74;

/** 波浪整体下沉一点，让船身与水面之间留出空隙。 */
const WAVE_DROP = 1.2;

function Sailboat(): JSX.Element {
  return (
    <svg
      viewBox="0 0 48 48"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      stroke="#2A2A2A"
      stroke-width={3.5}
      stroke-linecap="round"
      stroke-linejoin="round"
      role="presentation"
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      <g
        transform={`translate(${BOAT_PIVOT_X} ${BOAT_PIVOT_Y}) scale(${BOAT_SCALE}) translate(${-BOAT_PIVOT_X} ${-BOAT_PIVOT_Y})`}
      >
        <g data-part="boat" class="animal-loading__boat">
          <path d="M22.08 9.64 L 22.08 27.83 L 9.64 27.83 Z" fill="#E76F51" />
          <path d="M25.92 6.76 L 25.92 27.83 L 39.32 27.83 Z" fill="#FAEDCD" />
          <path d="M24 4.85 L 24 29.75" stroke="#2A2A2A" stroke-width={3} />
          <path d="M7.72 31.66 L 40.28 31.66 L 35.49 39.32 L 12.51 39.32 Z" fill="#8B5E3C" />
          <circle cx="29.75" cy="17.3" r="1.53" fill="#E76F51" stroke="none" />
        </g>
      </g>

      {/*
        嵌套 <svg> 就是裁剪窗口：默认 overflow: hidden，viewBox 与 x/width 使用同一套
        用户单位，因此等价于原版那个矩形 clipPath —— 但不需要 id，也就不必为每个实例
        生成唯一标识（见契约 loading.ts 的裁决记录）。
      */}
      <svg
        x={WAVE_WINDOW_X}
        y={0}
        width={WAVE_WINDOW_W}
        height={48}
        viewBox={`${WAVE_WINDOW_X} 0 ${WAVE_WINDOW_W} 48`}
      >
        <g transform={`translate(0 ${WAVE_DROP})`}>
          <g
            data-part="wave"
            class="animal-loading__wave"
            style={{ '--animal-sailboat-wave-scroll': `${WAVE_WINDOW_W}px` }}
          >
            <For each={WAVE_OFFSETS}>
              {(offset) => (
                <path
                  d={WAVE_PATH}
                  transform={`translate(${offset} 0)`}
                  stroke="#2A9D8F"
                  stroke-width={1.9}
                  fill="none"
                />
              )}
            </For>
          </g>
        </g>
      </svg>
    </svg>
  );
}

function SnowLayer(): JSX.Element {
  return (
    <>
      <div data-part="snow" class="animal-loading__snow" aria-hidden="true">
        <For each={FLAKES}>
          {(flake) => (
            <span
              data-part="flake"
              class="animal-loading__flake"
              style={{
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                left: flake.left,
                'animation-duration': `${flake.duration}s`,
                'animation-delay': `${flake.delay}s`,
              }}
            />
          )}
        </For>
      </div>
      <span data-part="vignette" class="animal-loading__vignette" aria-hidden="true" />
    </>
  );
}

/**
 * Loading —— L1（tools/contracts/contracts/loading.ts）。
 *
 * 两种形态共用 `active` / `delay` / `fadeDuration` 的显隐逻辑：
 * 显示后 `active=false` 先进入退出阶段（雪花形态淡出、圆形形态扩散），
 * 动画结束才真正卸载。
 */
export function Loading(props: LoadingProps): JSX.Element {
  const rest = omit(
    props,
    'type',
    'active',
    'showBoat',
    'tip',
    'delay',
    'fadeDuration',
    'zIndex',
    'class',
    'style',
  );

  const isCircle = createMemo(() => (props.type ?? 'snow') === 'circle');
  const active = () => props.active !== false;
  const delay = () => props.delay ?? 0;
  const fadeDuration = () => props.fadeDuration ?? 0.6;

  // 首帧不能等到 effect 才显示：挂载瞬间就 active 的场景（页面级 Loading）
  // 会漏出遮罩底下的内容。这里不复刻 React「在组件体里读 props 求初值」的写法
  // （Solid 的组件体不是追踪作用域，会触发 STRICT_READ_UNTRACKED），
  // 而是让首帧的 Show 条件直接读 props：`started` 在首次 effect 跑完后置真，
  // 之后显隐完全由内部 signal 决定（退出阶段不会被 active 立刻打断）。
  const [shown, setShown] = createSignal(false);
  const [started, setStarted] = createSignal(false);
  const [exiting, setExiting] = createSignal(false);
  const [maskRadius, setMaskRadius] = createSignal(0);
  const [rootEl, setRootEl] = createSignal<HTMLDivElement>();

  // React 版用 ref 镜像已提交的 shown；Solid 的读值同样滞后于写值，
  // 退出分支必须读这个镜像而不是刚写过的 signal。
  let shownNow = false;
  let showTimer: number | undefined;
  let hideTimer: number | undefined;

  const commitShown = (next: boolean) => {
    shownNow = next;
    setShown(next);
  };

  createEffect(
    () => [active(), delay(), fadeDuration()] as const,
    ([isActive, wait, fade]) => {
      setStarted(true);
      if (showTimer !== undefined) {
        window.clearTimeout(showTimer);
        showTimer = undefined;
      }

      if (isActive) {
        // 淡出途中恢复开启：取消卸载计时，立即回到不透明
        if (hideTimer !== undefined) {
          window.clearTimeout(hideTimer);
          hideTimer = undefined;
        }
        setExiting(false);
        if (wait === 0) {
          commitShown(true);
        } else {
          showTimer = window.setTimeout(() => {
            showTimer = undefined;
            commitShown(true);
          }, wait);
        }
        return;
      }

      // active=false：只有显示过才进入退出阶段
      if (shownNow) {
        setExiting(true);
        hideTimer = window.setTimeout(() => {
          hideTimer = undefined;
          commitShown(false);
          setExiting(false);
        }, fade * 1_000);
      }
    },
  );

  // 扩散半径需完全覆盖容器对角线，否则四角会残留一圈。
  // 单独一个 effect 而不并入退出分支：半径要在 data-masking 挂上之后才写入，
  // 这样自定义属性一定是从 0 变到目标值，transition 才真正插值。
  createEffect(
    () => [exiting(), isCircle(), rootEl()] as const,
    ([isExiting, circle, element]) => {
      if (!isExiting || !circle) {
        setMaskRadius(0);
        return;
      }
      const rect = element?.getBoundingClientRect();
      const width = rect?.width || window.innerWidth;
      const height = rect?.height || window.innerHeight;
      setMaskRadius(Math.ceil(Math.hypot(width, height) / 2) + 50);
    },
  );

  // 卸载时清掉两个计时器，避免已经卸载的实例继续改 signal。
  onSettled(
    () => () => {
      if (showTimer !== undefined) window.clearTimeout(showTimer);
      if (hideTimer !== undefined) window.clearTimeout(hideTimer);
    },
  );

  const rootClass = createMemo(() =>
    [
      'animal-loading',
      isCircle() ? 'animal-loading--circle' : 'animal-loading--snow',
      props.class ?? '',
    ]
      .filter(Boolean)
      .join(' '),
  );

  const rootStyle = createMemo<JSX.CSSProperties>(() => {
    const fade = fadeDuration();
    return {
      'z-index': props.zIndex ?? 3000,
      ...(isCircle() ? { '--animal-loading-mask-duration': `${fade}s` } : {}),
      ...(isCircle() ? { '--animal-loading-mask-r': `${maskRadius()}px` } : {}),
      ...(exiting() && !isCircle() ? { 'transition-duration': `${fade}s` } : {}),
      ...props.style,
    };
  });

  // 两种退出方式互斥：snow 整体淡出（data-exiting → opacity: 0），
  // circle 只开圆孔、遮罩本身保持不透明（data-masking）。
  // 两者同时挂会让 circle 的遮罩一起淡出，扩散效果被冲掉。
  return (
    <Show when={shown() || (!started() && active() && delay() === 0)}>
      <div
        {...rest}
        ref={setRootEl}
        data-part="root"
        class={rootClass()}
        style={rootStyle()}
        data-exiting={exiting() && !isCircle() ? '' : undefined}
        data-masking={exiting() && isCircle() ? '' : undefined}
        role="status"
      >
        <Show when={isCircle()} fallback={<SnowLayer />}>
          <Show when={props.showBoat !== false}>
            <div data-part="sailboat" class="animal-loading__sailboat" aria-hidden="true">
              <Sailboat />
            </div>
          </Show>
        </Show>
        <Show
          when={props.tip !== undefined}
          fallback={
            <span data-part="srOnly" class="animal-loading__sr-only">
              加载中
            </span>
          }
        >
          <div data-part="tip" class="animal-loading__tip">
            {props.tip}
          </div>
        </Show>
      </div>
    </Show>
  );
}

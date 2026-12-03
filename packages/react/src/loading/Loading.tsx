'use client';

import { createSnowflakes } from '@animal-island/core';
import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactNode,
} from 'react';

import { cx } from '../internal/attrs.js';

export type LoadingType = 'snow' | 'circle';

export interface LoadingProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** 加载屏形态，默认 `snow`（全屏落雪）；`circle` 为帆船 + 圆形扩散 */
  type?: LoadingType;
  /** 是否显示；改回 `false` 时按 `fadeDuration` 渐变消失 */
  active?: boolean;
  /** `circle` 形态下是否渲染帆船，`false` 时只留遮罩 */
  showBoat?: boolean;
  /** 中央提示文字；不传时只给读屏保留「加载中」 */
  tip?: ReactNode;
  /** 延迟显示（毫秒），避免加载过快时闪一下；0 表示立即显示 */
  delay?: number;
  /** 渐变消失时长（秒）；`circle` 形态下同时是圆形扩散的时长 */
  fadeDuration?: number;
  /** 全屏层级，默认 3000 */
  zIndex?: number;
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

function Sailboat() {
  return (
    <svg
      viewBox="0 0 48 48"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      stroke="#2A2A2A"
      strokeWidth={3.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      role="presentation"
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      <g
        transform={`translate(${BOAT_PIVOT_X} ${BOAT_PIVOT_Y}) scale(${BOAT_SCALE}) translate(${-BOAT_PIVOT_X} ${-BOAT_PIVOT_Y})`}
      >
        <g data-part="boat" className="animal-loading__boat">
          <path d="M22.08 9.64 L 22.08 27.83 L 9.64 27.83 Z" fill="#E76F51" />
          <path d="M25.92 6.76 L 25.92 27.83 L 39.32 27.83 Z" fill="#FAEDCD" />
          <path d="M24 4.85 L 24 29.75" stroke="#2A2A2A" strokeWidth={3} />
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
            className="animal-loading__wave"
            style={{ '--animal-sailboat-wave-scroll': `${WAVE_WINDOW_W}px` } as CSSProperties}
          >
            {WAVE_OFFSETS.map((offset) => (
              <path
                key={offset}
                d={WAVE_PATH}
                transform={`translate(${offset} 0)`}
                stroke="#2A9D8F"
                strokeWidth={1.9}
                fill="none"
              />
            ))}
          </g>
        </g>
      </svg>
    </svg>
  );
}

/**
 * Loading —— L1（tools/contracts/contracts/loading.ts）。
 *
 * 两种形态共用 `active` / `delay` / `fadeDuration` 的显隐逻辑：
 * 显示后 `active=false` 先进入退出阶段（雪花形态淡出、圆形形态扩散），
 * 动画结束才真正卸载。
 */
export function Loading({
  type = 'snow',
  active = true,
  showBoat = true,
  tip,
  delay = 0,
  fadeDuration = 0.6,
  zIndex = 3000,
  className,
  style,
  ...rest
}: LoadingProps) {
  const isCircle = type === 'circle';

  // 初值直接由 props 推导：若从 false 起步，要等 effect 跑完才置 true，
  // 首帧会漏出遮罩底下的内容 —— 挂载瞬间就 active 的场景（页面级 Loading）
  // 会看到内容闪一下再被盖住。
  const [shown, setShown] = useState(active && delay === 0);
  const [exiting, setExiting] = useState(false);
  const [maskRadius, setMaskRadius] = useState(0);

  const shownRef = useRef(shown);
  const showTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const rootRef = useRef<HTMLDivElement>(null);

  shownRef.current = shown;

  useEffect(() => {
    if (showTimerRef.current !== undefined) clearTimeout(showTimerRef.current);

    if (active) {
      // 淡出途中恢复开启：取消卸载计时，立即回到不透明
      if (hideTimerRef.current !== undefined) clearTimeout(hideTimerRef.current);
      setExiting(false);
      if (delay === 0) {
        setShown(true);
      } else {
        showTimerRef.current = setTimeout(() => setShown(true), delay);
      }
      return () => {
        if (showTimerRef.current !== undefined) clearTimeout(showTimerRef.current);
      };
    }

    // active=false：只有显示过才进入退出阶段
    if (shownRef.current) {
      setExiting(true);
      hideTimerRef.current = setTimeout(() => {
        setShown(false);
        setExiting(false);
      }, fadeDuration * 1_000);
    }
    return undefined;
  }, [active, delay, fadeDuration]);

  // 扩散半径需完全覆盖容器对角线，否则四角会残留一圈。
  // 单独一个 effect 而不并入退出分支：半径要在 data-masking 挂上之后才写入，
  // 这样自定义属性一定是从 0 变到目标值，transition 才真正插值。
  useEffect(() => {
    if (!exiting || !isCircle) {
      setMaskRadius(0);
      return;
    }
    const rect = rootRef.current?.getBoundingClientRect();
    const width = rect?.width || window.innerWidth;
    const height = rect?.height || window.innerHeight;
    setMaskRadius(Math.ceil(Math.hypot(width, height) / 2) + 50);
  }, [exiting, isCircle]);

  useEffect(
    () => () => {
      if (showTimerRef.current !== undefined) clearTimeout(showTimerRef.current);
      if (hideTimerRef.current !== undefined) clearTimeout(hideTimerRef.current);
    },
    [],
  );

  if (!shown) return null;

  const rootStyle: CSSProperties = {
    zIndex,
    ...(isCircle ? { '--animal-loading-mask-duration': `${fadeDuration}s` } as CSSProperties : {}),
    ...(isCircle ? { '--animal-loading-mask-r': `${maskRadius}px` } as CSSProperties : {}),
    ...(exiting && !isCircle ? { transitionDuration: `${fadeDuration}s` } : {}),
    ...style,
  };

  // 两种退出方式互斥：snow 整体淡出（data-exiting → opacity: 0），
  // circle 只开圆孔、遮罩本身保持不透明（data-masking）。
  // 两者同时挂会让 circle 的遮罩一起淡出，扩散效果被冲掉。
  return (
    <div
      {...rest}
      ref={rootRef}
      data-part="root"
      className={cx(
        'animal-loading',
        isCircle ? 'animal-loading--circle' : 'animal-loading--snow',
        className,
      )}
      style={rootStyle}
      data-exiting={exiting && !isCircle ? '' : undefined}
      data-masking={exiting && isCircle ? '' : undefined}
      role="status"
    >
      {isCircle
        ? showBoat && (
            <div data-part="sailboat" className="animal-loading__sailboat" aria-hidden="true">
              <Sailboat />
            </div>
          )
        : (
          <>
            <div data-part="snow" className="animal-loading__snow" aria-hidden="true">
              {FLAKES.map((flake, index) => (
                <span
                  key={index}
                  data-part="flake"
                  className="animal-loading__flake"
                  style={{
                    width: flake.size,
                    height: flake.size,
                    left: flake.left,
                    animationDuration: `${flake.duration}s`,
                    animationDelay: `${flake.delay}s`,
                  }}
                />
              ))}
            </div>
            <span data-part="vignette" className="animal-loading__vignette" aria-hidden="true" />
          </>
        )}
      {tip !== undefined ? (
        <div data-part="tip" className="animal-loading__tip">
          {tip}
        </div>
      ) : (
        <span data-part="srOnly" className="animal-loading__sr-only">
          加载中
        </span>
      )}
    </div>
  );
}

Loading.displayName = 'Loading';

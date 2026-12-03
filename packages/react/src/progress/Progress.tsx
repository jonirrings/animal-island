'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ComponentPropsWithoutRef } from 'react';

import { cx } from '../internal/attrs.js';

export type ProgressSize = 'small' | 'middle' | 'large';
export type ProgressInfoPosition = 'inside' | 'right' | 'top';
export type ProgressVariant = 'sweet-corner' | 'forest-grove' | 'starry-camp' | 'coffee-break';
export type ProgressTone = 'mint' | 'yellow' | 'green' | 'brown' | 'pink';

export interface ProgressProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** 当前百分比，0–100 */
  percent: number;
  /** 尺寸 */
  size?: ProgressSize;
  /** fill 背景场景图；只输出 data-scene，图片走 --animal-scene-* 变量 */
  variant?: ProgressVariant;
  /** 预设配色；mint 为默认渐变。variant / color 优先于它 */
  tone?: ProgressTone;
  /** 自定义 fill 颜色 */
  color?: string;
  /** 是否在 fill 上叠加波浪装饰 */
  wave?: boolean;
  /** 波浪是否播放（仅 wave 时有效） */
  animated?: boolean;
  /** 是否显示百分比文字 */
  showInfo?: boolean;
  /** 自定义文字格式化 */
  infoFormat?: (percent: number) => string;
  /** 百分比文字位置 */
  infoPosition?: ProgressInfoPosition;
  /** fill 宽度动画时长（秒），0 = 不动画 */
  duration?: number;
  /** progressbar 的无障碍标签 */
  ariaLabel?: string;
  /** 关联外部可见标题的 id */
  ariaLabelledby?: string;
}

const INSIDE_MIN_FILL = 18;

/**
 * Progress —— L0（tools/contracts/contracts/progress.ts）。
 *
 * 场景图不打包进组件（§5.6）：fill 只输出 data-scene，样式读 --animal-scene-*。
 */
export function Progress({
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
  style,
  ...rest
}: ProgressProps) {
  const safePercent = useMemo(() => {
    if (typeof percent !== 'number' || Number.isNaN(percent)) return 0;
    return Math.max(0, Math.min(100, percent));
  }, [percent]);

  const renderedInfo = useMemo(
    () => (infoFormat ? infoFormat(safePercent) : `${Math.round(safePercent)}%`),
    [infoFormat, safePercent],
  );

  // 场景图按整条轨道宽度铺满，需要实测轨道宽（动态几何，允许内联）
  const trackRef = useRef<HTMLDivElement>(null);
  const [trackWidth, setTrackWidth] = useState(0);

  useEffect(() => {
    const element = trackRef.current;
    if (!element) return;
    setTrackWidth(element.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver((entries) => {
      setTrackWidth(entries[0]?.contentRect?.width ?? element.clientWidth);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const fillStyle: CSSProperties = {
    width: `${safePercent}%`,
    transitionDuration: `${duration}s`,
    ...(variant
      ? {
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'left top',
          backgroundSize: trackWidth > 0 ? `${trackWidth}px auto` : '100% auto',
        }
      : color
        ? {
            backgroundColor: color,
            backgroundImage:
              'linear-gradient(180deg, rgb(255 255 255 / 24%), transparent 60%, rgb(61 52 40 / 8%))',
          }
        : {}),
  };

  const insideVisible = showInfo && infoPosition === 'inside' && safePercent >= INSIDE_MIN_FILL;
  const insideFallback = showInfo && infoPosition === 'inside' && safePercent < INSIDE_MIN_FILL;
  const wavePlaying = wave && animated && safePercent > 0 && safePercent < 100;

  return (
    <div
      {...rest}
      data-part="root"
      className={cx('animal-progress', className)}
      style={style}
      role="progressbar"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(safePercent)}
      aria-valuetext={renderedInfo}
    >
      <div data-part="row" className={cx('animal-progress__row', `animal-progress__row--${infoPosition}`)}>
        {showInfo && infoPosition === 'top' && (
          <div data-part="info" className="animal-progress__info animal-progress__info--top">
            {renderedInfo}
          </div>
        )}
        <div
          ref={trackRef}
          data-part="track"
          className={cx('animal-progress__track', `animal-progress__track--${size}`)}
        >
          <div
            data-part="fill"
            data-scene={variant}
            data-tone={tone}
            data-no-transition={duration === 0 ? '' : undefined}
            className="animal-progress__fill"
            style={fillStyle}
          >
            {wave && (
              <span
                aria-hidden="true"
                data-part="wave"
                className="animal-progress__wave"
                style={{ '--animal-wave-play-state': wavePlaying ? 'running' : 'paused' } as CSSProperties}
              />
            )}
            {insideVisible && (
              <span data-part="infoInside" className="animal-progress__info-inside">
                {renderedInfo}
              </span>
            )}
          </div>
          {insideFallback && (
            <span
              data-part="infoInside"
              className="animal-progress__info-inside animal-progress__info-inside--fallback"
            >
              {renderedInfo}
            </span>
          )}
        </div>
        {showInfo && infoPosition === 'right' && (
          <div data-part="info" className="animal-progress__info animal-progress__info--right">
            {renderedInfo}
          </div>
        )}
      </div>
    </div>
  );
}

Progress.displayName = 'Progress';

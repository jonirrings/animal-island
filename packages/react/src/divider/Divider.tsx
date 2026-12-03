'use client';

import { iconCycles } from '@animal-island/core';
import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactNode,
} from 'react';

import { cx } from '../internal/attrs.js';
import { useWavePlayState } from '../internal/wave.js';

export type DividerType =
  | 'dashed-brown'
  | 'thin'
  | 'hairline'
  | 'wave-yellow'
  | 'squiggle'
  | 'ocean-wave';

export interface DividerProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** 分隔线类型（type 与 icon 二选一，icon 优先） */
  type?: DividerType;
  /** 是否播放海浪动画，仅 type="ocean-wave" 生效，默认 true */
  animated?: boolean;
  /** 图标节点；传入时渲染「图标 + 连接线」铺满整行 */
  icon?: ReactNode;
  /** 图标占位宽度（px），用于计算循环节奏 */
  iconSize?: number;
  /** 相邻图标之间的连接线长度（px） */
  iconGap?: number;
}

/**
 * Divider —— L0（tools/contracts/contracts/divider.ts）。
 *
 * icon 模式与 ocean-wave 的测量、播放状态都只在浏览器里做；SSR 首屏渲染 1 个循环，
 * 挂载后再按容器宽度补齐，不需要「是否水合」的分支。
 */
export function Divider({
  type = 'dashed-brown',
  animated = true,
  icon,
  iconSize = 24,
  iconGap = 8,
  className,
  ...rest
}: DividerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [cycles, setCycles] = useState(1);
  const playing = useWavePlayState(rootRef, type === 'ocean-wave' && animated && !icon);

  useEffect(() => {
    if (!icon) return;
    const element = rootRef.current;
    if (!element) return;

    const update = () => setCycles(iconCycles(element.clientWidth, iconSize, iconGap));
    update();
    if (typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [icon, iconSize, iconGap]);

  if (icon) {
    return (
      <div
        {...rest}
        ref={rootRef}
        data-part="root"
        data-icon=""
        className={cx('animal-divider', 'animal-divider--icon', className)}
      >
        {Array.from({ length: cycles }, (_, index) => (
          <div key={index} className="animal-divider__icon-cycle" data-part="iconCycle">
            {icon}
            {index < cycles - 1 && (
              <span
                className="animal-divider__icon-gap"
                data-part="iconGap"
                style={{ width: iconGap }}
              >
                <span className="animal-divider__icon-line" data-part="iconLine" />
              </span>
            )}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      {...rest}
      ref={rootRef}
      data-part="root"
      className={cx('animal-divider', `animal-divider--${type}`, className)}
    >
      {type === 'ocean-wave' && (
        <span
          aria-hidden="true"
          data-part="wave"
          className="animal-divider__wave"
          style={{ '--animal-wave-play-state': playing ? 'running' : 'paused' } as CSSProperties}
        />
      )}
    </div>
  );
}

Divider.displayName = 'Divider';

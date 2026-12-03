'use client';

import { fitsSquare, toNumeric } from '@animal-island/core';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

import { cx } from '../internal/attrs.js';

export type BadgeSize = 'small' | 'medium';

export type BadgeColor =
  | 'app-red'
  | 'app-pink'
  | 'app-orange'
  | 'app-yellow'
  | 'app-teal'
  | 'app-green'
  | 'app-blue'
  | 'purple'
  | 'lime-green'
  | 'yellow-green'
  | 'brown'
  | 'warm-peach-pink';

export interface BadgeProps extends Omit<ComponentPropsWithoutRef<'span'>, 'children' | 'title'> {
  /** 展示的内容：数字 / 字符串，或任意节点 */
  count?: ReactNode;
  /** 展示封顶的数字值，超过时显示为 `${overflowCount}+` */
  overflowCount?: number;
  /** 数值为 0 时是否展示 */
  showZero?: boolean;
  /** 不展示数字，只展示一个小圆点 */
  dot?: boolean;
  /** 尺寸，仅对数字角标生效（dot 尺寸固定） */
  size?: BadgeSize;
  /** 颜色，与 Card / Tag 调色板一致 */
  color?: BadgeColor;
  /** 角标的原生 tooltip；缺省时用未封顶的真实数值 */
  title?: string;
  /** 徽标包裹的元素；不传即为独立使用 */
  children?: ReactNode;
}

/**
 * Badge —— L0（tools/contracts/contracts/badge.ts）。
 *
 * 只输出契约规定的类名与 data-*：布尔状态 `data-standalone` / `data-dot`（存在即真），
 * 尺寸与颜色是修饰符。类名顺序固定为 size → circle → color。
 */
export function Badge({
  count = null,
  overflowCount = 99,
  showZero = false,
  dot = false,
  size = 'medium',
  color = 'app-red',
  title,
  className,
  children,
  ...rest
}: BadgeProps) {
  const numeric = toNumeric(count);
  // 封顶只对纯数字生效，100 → "99+"
  const displayCount = numeric !== null && numeric > overflowCount ? `${overflowCount}+` : count;
  const isZero = displayCount === 0 || displayCount === '0';
  const showAsDot = dot && !isZero;
  // 空字符串（含纯空白）与 null / undefined 一样视为无内容，避免渲染出空心胶囊
  const isEmpty =
    count === null || count === undefined || (typeof count === 'string' && count.trim() === '');
  const isHidden = !showAsDot && (isEmpty || (isZero && !showZero));
  const isStandalone = children === undefined || children === null;

  // 未显式传 title 时用真实数值：显示 99+，提示仍是 100
  const indicatorTitle =
    title ??
    (!showAsDot && (typeof count === 'number' || typeof count === 'string')
      ? String(count)
      : undefined);

  return (
    <span
      {...rest}
      data-part="root"
      data-standalone={isStandalone ? '' : undefined}
      className={cx('animal-badge', className)}
    >
      {children}
      {!isHidden && (
        <sup
          data-part="indicator"
          data-dot={showAsDot ? '' : undefined}
          className={cx(
            'animal-badge__indicator',
            `animal-badge--${size}`,
            fitsSquare(displayCount) && 'animal-badge--circle',
            `animal-badge--color-${color}`,
          )}
          title={indicatorTitle}
        >
          {showAsDot ? null : displayCount}
        </sup>
      )}
    </span>
  );
}

Badge.displayName = 'Badge';

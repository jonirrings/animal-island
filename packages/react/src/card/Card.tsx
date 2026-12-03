import type { ComponentPropsWithoutRef, ReactNode } from 'react';

import { cx } from '../internal/attrs.js';

export type CardType = 'default' | 'dashed';
export type CardColor =
  | 'default'
  | 'app-pink'
  | 'purple'
  | 'app-blue'
  | 'app-yellow'
  | 'app-orange'
  | 'app-teal'
  | 'app-green'
  | 'app-red'
  | 'lime-green'
  | 'yellow-green'
  | 'brown'
  | 'warm-peach-pink';
export type CardPattern = 'none' | Exclude<CardColor, 'default'> | 'default';

export interface CardProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** 卡片类型 */
  type?: CardType;
  /** 背景颜色 */
  color?: CardColor;
  /** 背景点阵花纹 */
  pattern?: CardPattern;
  /** hover 效果（cursor pointer + translateY），默认 false */
  hoverable?: boolean;
  children?: ReactNode;
}

/** Card —— L0（tools/contracts/contracts/card.ts）。只输出类名与 data-hoverable。 */
export function Card({
  type = 'default',
  color = 'default',
  pattern = 'none',
  hoverable = false,
  className,
  children,
  ...rest
}: CardProps) {
  return (
    <div
      {...rest}
      data-part="root"
      data-hoverable={hoverable ? '' : undefined}
      className={cx(
        'animal-card',
        `animal-card--${type}`,
        color !== 'default' && `animal-card--color-${color}`,
        pattern !== 'none' && `animal-card--pattern-${pattern}`,
        className,
      )}
    >
      {children}
    </div>
  );
}

Card.displayName = 'Card';

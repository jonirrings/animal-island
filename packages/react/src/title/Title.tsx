import type { ComponentPropsWithoutRef, ReactNode } from 'react';

import { cx } from '../internal/attrs.js';

export type TitleSize = 'small' | 'middle' | 'large';

export type TitleColor =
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

export type TitleVariant = 'ribbon' | 'layer' | 'tab';

export interface TitleProps extends Omit<ComponentPropsWithoutRef<'span'>, 'children'> {
  /** 尺寸 */
  size?: TitleSize;
  /** 配色，与 Card 同名色板 */
  color?: TitleColor;
  /** 视觉变体：ribbon 飘带（默认）/ layer 双层纸 / tab 折角便签 */
  variant?: TitleVariant;
  children?: ReactNode;
}

const colorClass = (color: TitleColor) =>
  color === 'default' ? undefined : `animal-title--color-${color}`;

/**
 * Title —— L0（tools/contracts/contracts/title.ts）。
 *
 * 尺寸与颜色都是修饰符：尺寸落在 root，颜色落在装饰层（因为三层颜色都靠它改变量）。
 * 装饰层全部 aria-hidden，只有文本节点可读。
 */
export function Title({
  size = 'middle',
  color = 'default',
  variant = 'ribbon',
  className,
  children,
  ...rest
}: TitleProps) {
  const tint = colorClass(color);
  const rootClass = cx('animal-title', `animal-title--${size}`, `animal-title--${variant}`, className);

  if (variant === 'layer') {
    return (
      <span {...rest} data-part="root" className={rootClass}>
        <span data-part="layer" className={cx('animal-title__layer', tint)}>
          <span data-part="layerFront" className="animal-title__layer-front">
            {children}
          </span>
        </span>
      </span>
    );
  }

  if (variant === 'tab') {
    return (
      <span {...rest} data-part="root" className={rootClass}>
        <span data-part="tab" className={cx('animal-title__tab', tint)}>
          <span data-part="tabText" className="animal-title__tab-text">
            {children}
          </span>
        </span>
      </span>
    );
  }

  return (
    <span {...rest} data-part="root" className={rootClass}>
      <span data-part="ribbon" className={cx('animal-title__ribbon', tint)}>
        <span
          data-part="ribbonBack"
          className="animal-title__ribbon-back animal-title__ribbon-back--left"
          aria-hidden="true"
        />
        <span
          data-part="ribbonBack"
          className="animal-title__ribbon-back animal-title__ribbon-back--right"
          aria-hidden="true"
        />
        <span
          data-part="ribbonFold"
          className="animal-title__ribbon-fold animal-title__ribbon-fold--left"
          aria-hidden="true"
        />
        <span
          data-part="ribbonFold"
          className="animal-title__ribbon-fold animal-title__ribbon-fold--right"
          aria-hidden="true"
        />
        <span
          data-part="ribbonFront"
          className="animal-title__ribbon-front"
          aria-hidden="true"
        />
        <span data-part="ribbonText" className="animal-title__ribbon-text">
          {children}
        </span>
      </span>
    </span>
  );
}

Title.displayName = 'Title';

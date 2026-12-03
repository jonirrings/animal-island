import type { CSSProperties, ComponentPropsWithoutRef, ReactNode } from 'react';

import { cx } from '../internal/attrs.js';

export type SkeletonVariant = 'text' | 'circle' | 'rect' | 'paragraph';
export type SkeletonPresetSize = 'small' | 'middle' | 'large';

export interface SkeletonProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** 是否显示骨架屏（false 时直接渲染 children） */
  loading?: boolean;
  /** 骨架屏变体 */
  variant?: SkeletonVariant;
  /** 是否启用流光动画 */
  active?: boolean;
  /** 行数（paragraph 模式有效） */
  rows?: number;
  /** 宽度（text 模式有效） */
  width?: number | string;
  /** 每行宽度（paragraph 模式有效） */
  rowWidths?: (number | string)[];
  /** 宽高（circle / rect 模式有效） */
  widthValue?: number | string;
  heightValue?: number | string;
  children?: ReactNode;
}

const DEFAULT_PARAGRAPH_WIDTHS = ['100%', '92%', '84%', '76%', '68%'];

const toCss = (value: number | string) => (typeof value === 'number' ? `${value}px` : value);

const rootClass = (variant: SkeletonVariant) => cx('animal-skeleton', `animal-skeleton--${variant}`);

/** 骨架屏根元素的公共部分：data-active 表达流光开关。 */
function baseProps(variant: SkeletonVariant, active: boolean) {
  return {
    'data-part': 'root',
    'data-active': active ? '' : undefined,
    'aria-hidden': true,
    className: rootClass(variant),
  } as const;
}

export function Skeleton({
  loading = true,
  variant = 'text',
  active = true,
  rows = 3,
  width,
  rowWidths,
  widthValue,
  heightValue,
  className,
  style,
  children,
  ...rest
}: SkeletonProps) {
  if (!loading && children) return <>{children}</>;

  if (variant === 'paragraph') {
    const widths = Array.isArray(rowWidths) && rowWidths.length > 0 ? rowWidths : DEFAULT_PARAGRAPH_WIDTHS;
    const count = Math.max(1, rows);
    return (
      <div {...rest} {...baseProps('paragraph', active)} className={cx(rootClass('paragraph'), className)} style={style}>
        {Array.from({ length: count }, (_, index) => (
          <div
            key={index}
            data-part="line"
            className="animal-skeleton__line"
            style={{ width: toCss(widths[index] ?? widths[widths.length - 1] ?? '100%') }}
          />
        ))}
      </div>
    );
  }

  const sizeStyle: CSSProperties =
    variant === 'circle'
      ? (() => {
          const size = widthValue ?? heightValue ?? 44;
          return { width: toCss(size), height: toCss(size) };
        })()
      : variant === 'rect'
        ? {
            width: toCss(widthValue ?? '100%'),
            height: toCss(heightValue ?? 120),
          }
        : {
            width: toCss(width ?? '100%'),
            height: toCss(heightValue ?? 16),
          };

  return (
    <div
      {...rest}
      {...baseProps(variant, active)}
      className={cx(rootClass(variant), className)}
      style={{ ...sizeStyle, ...style }}
    />
  );
}

Skeleton.displayName = 'Skeleton';

const BTN_SIZE: Record<SkeletonPresetSize, { width: number; height: number }> = {
  small: { width: 80, height: 32 },
  middle: { width: 100, height: 45 },
  large: { width: 130, height: 48 },
};

const INPUT_SIZE: Record<SkeletonPresetSize, { width: number; height: number }> = {
  small: { width: 160, height: 32 },
  middle: { width: 200, height: 40 },
  large: { width: 240, height: 48 },
};

const AVATAR_SIZE: Record<SkeletonPresetSize, number> = { small: 32, middle: 44, large: 56 };

export interface SkeletonButtonProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  size?: SkeletonPresetSize;
  active?: boolean;
}

export function SkeletonButton({ size = 'middle', active = true, className, style, ...rest }: SkeletonButtonProps) {
  const dim = BTN_SIZE[size];
  return (
    <div
      {...rest}
      data-part="root"
      data-active={active ? '' : undefined}
      aria-hidden="true"
      className={cx('animal-skeleton', 'animal-skeleton--btn', className)}
            style={{ width: dim.width, height: dim.height, borderRadius: 50, ...style }}
    />
  );
}

SkeletonButton.displayName = 'SkeletonButton';

export interface SkeletonInputProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  size?: SkeletonPresetSize;
  active?: boolean;
}

export function SkeletonInput({ size = 'middle', active = true, className, style, ...rest }: SkeletonInputProps) {
  const dim = INPUT_SIZE[size];
  return (
    <div
      {...rest}
      data-part="root"
      data-active={active ? '' : undefined}
      aria-hidden="true"
      className={cx('animal-skeleton', 'animal-skeleton--input', className)}
      style={{ width: dim.width, height: dim.height, borderRadius: 50, ...style }}
    />
  );
}

SkeletonInput.displayName = 'SkeletonInput';

export interface SkeletonAvatarProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  size?: SkeletonPresetSize;
  shape?: 'circle' | 'square';
  active?: boolean;
}

export function SkeletonAvatar({
  size = 'middle',
  shape = 'circle',
  active = true,
  className,
  style,
  ...rest
}: SkeletonAvatarProps) {
  const px = AVATAR_SIZE[size];
  return (
    <div
      {...rest}
      data-part="root"
      data-active={active ? '' : undefined}
      data-shape={shape === 'square' ? '' : undefined}
      aria-hidden="true"
      className={cx('animal-skeleton', 'animal-skeleton--avatar', className)}
      style={{ width: px, height: px, borderRadius: shape === 'circle' ? '50%' : 12, ...style }}
    />
  );
}

SkeletonAvatar.displayName = 'SkeletonAvatar';

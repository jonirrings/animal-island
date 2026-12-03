import type { ComponentPropsWithoutRef, ReactNode } from 'react';

import { cx } from '../internal/attrs.js';

export type BackgroundType =
  | 'default'
  | 'grid'
  | 'dots-dark-green'
  | 'sprinkles'
  | 'sweet-corner'
  | 'coffee-break'
  | 'dots-pink'
  | 'dots-purple'
  | 'dots-blue'
  | 'dots-yellow'
  | 'dots-orange'
  | 'dots-teal'
  | 'dots-green'
  | 'dots-red'
  | 'dots-lime-green'
  | 'dots-yellow-green'
  | 'dots-brown'
  | 'dots-warm-peach-pink'
  | 'dots-gray';

export interface BackgroundProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** 背景图案类型，默认奶油色波点 */
  type?: BackgroundType;
  children?: ReactNode;
}

/** 需要场景图的两种 type；图片由 `--animal-scene-*` 变量提供（§5.6）。 */
const SCENE_TYPES = new Set<BackgroundType>(['sweet-corner', 'coffee-break']);

/**
 * Background —— L0（tools/contracts/contracts/background.ts）。
 *
 * 壁纸是纯 CSS；场景图类型只输出 `data-scene`，组件不引用任何图片资源。
 */
export function Background({ type = 'default', className, children, ...rest }: BackgroundProps) {
  return (
    <div
      {...rest}
      data-part="root"
      data-scene={SCENE_TYPES.has(type) ? type : undefined}
      className={cx('animal-background', `animal-background--${type}`, className)}
    >
      {children}
    </div>
  );
}

Background.displayName = 'Background';

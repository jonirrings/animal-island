'use client';

import type { ComponentPropsWithoutRef, ReactNode } from 'react';

import { cx } from '../internal/attrs.js';

export type CursorType = 'default' | 'raindrop';

export interface CursorProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  children?: ReactNode;
  /**
   * 光标风格，默认 `default`。
   * - `default`：粗描边圆角箭头
   * - `raindrop`：蓝色雨滴
   */
  type?: CursorType;
  /**
   * 是否对所有后代强制覆盖光标，默认 `true`。
   *
   * `false` 时**只有容器自身**是自定义光标：普通后代一律 `cursor: auto`，
   * 交互元素保留 pointer / text / not-allowed。也就是说容器必须自己承担悬停面 ——
   * 若在容器里再垫一个铺满的子元素，鼠标落在它身上就读不到自定义光标了。
   */
  forceAll?: boolean;
}

/**
 * Cursor —— L0。
 *
 * 只输出 `animal-cursor*` 类名与 CSS 变量，样式在 `@animal-island/styles/components/cursor.css`。
 * 旧版在这里 `import './cursor.css'`，新方案禁止组件包引样式（§4.1）。
 */
export function Cursor({
  type = 'default',
  forceAll = true,
  className,
  children,
  ...rest
}: CursorProps) {
  return (
    <div
      {...rest}
      data-part="root"
      className={cx(
        'animal-cursor',
        forceAll ? 'animal-cursor--force' : 'animal-cursor--scoped',
        type === 'raindrop' && 'animal-cursor--raindrop',
        className,
      )}
    >
      {children}
    </div>
  );
}

Cursor.displayName = 'Cursor';

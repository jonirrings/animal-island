import { normalizeThumbSize } from '@animal-island/core';
import type { CSSProperties, ComponentPropsWithoutRef, ReactNode } from 'react';

import { cx } from '../internal/attrs.js';

export type ScrollbarDirection = 'vertical' | 'horizontal' | 'both';

export interface ScrollbarProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'style'> {
  /** 容器高度，数字按 px 处理 */
  height?: number | string;
  /** 容器最大高度 */
  maxHeight?: number | string;
  /** 容器宽度 */
  width?: number | string;
  /** 容器最大宽度 */
  maxWidth?: number | string;
  /** 滚动方向，默认 vertical */
  direction?: ScrollbarDirection;
  /** 滑块颜色，默认取次级文字色 */
  thumbColor?: string;
  /** 滑块粗细（px），默认 8；0 隐藏滚动条（内容仍可滚动） */
  thumbSize?: number;
  /** 是否显示轨道底色 */
  showTrack?: boolean;
  children?: ReactNode;
  style?: CSSProperties;
}

/**
 * Scrollbar —— L0（tools/contracts/contracts/scrollbar.ts）。
 *
 * 替换 `::-webkit-scrollbar` 的外观，行为与键盘、惯性、触摸全部保留。
 * Firefox 走样式层的 `@supports not selector(::-webkit-scrollbar)` 分支。
 */
export function Scrollbar({
  height,
  maxHeight,
  width,
  maxWidth,
  direction = 'vertical',
  thumbColor,
  thumbSize = 8,
  showTrack = false,
  className,
  style,
  children,
  tabIndex = 0,
  ...rest
}: ScrollbarProps) {
  const size = normalizeThumbSize(thumbSize);

  return (
    <div
      {...rest}
      data-part="root"
      data-show-track={showTrack ? '' : undefined}
      data-hidden={size === 0 ? '' : undefined}
      className={cx('animal-scrollbar', `animal-scrollbar--${direction}`, className)}
      style={
        {
          height,
          maxHeight,
          width,
          maxWidth,
          '--animal-scrollbar-thumb': thumbColor,
          '--animal-scrollbar-size': `${size}px`,
          ...style,
        } as CSSProperties
      }
      tabIndex={tabIndex}
    >
      {children}
    </div>
  );
}

Scrollbar.displayName = 'Scrollbar';

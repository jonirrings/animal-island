'use client';

import type { ComponentPropsWithoutRef, KeyboardEvent, MouseEvent, ReactNode } from 'react';

import { cx } from '../internal/attrs.js';
import { useScopedMessages } from '../internal/environment.js';
import type { DeepPartial, Messages } from '@animal-island/messages';

export type TagSize = 'small' | 'medium' | 'large';
export type TagVariant = 'solid' | 'outlined' | 'dashed' | 'soft';
export type TagColor =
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

export interface TagProps extends Omit<ComponentPropsWithoutRef<'span'>, 'children' | 'onClick'> {
  /** 尺寸 */
  size?: TagSize;
  /** 风格变体：solid 填充、outlined 描边、dashed 虚线、soft 柔和 */
  variant?: TagVariant;
  /** 颜色，与 Card / Badge 同色板 */
  color?: TagColor;
  /** 是否可关闭 */
  closable?: boolean;
  /** 禁用状态 */
  disabled?: boolean;
  /** 点击回调，传入后标签可点击 */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  /** 关闭回调 */
  onClose?: (event: MouseEvent<HTMLElement>) => void;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['tag']>;
  children?: ReactNode;
}

/**
 * Tag —— L0（tools/contracts/contracts/tag.ts）。
 *
 * 类名顺序固定：块 → size → variant → color；状态用 data-disabled / data-interactive。
 * 关闭按钮的无障碍名来自 messages，默认「关闭」。
 */
export function Tag({
  size = 'medium',
  variant = 'soft',
  color = 'default',
  closable = false,
  disabled = false,
  onClick,
  onClose,
  messages,
  className,
  children,
  ...rest
}: TagProps) {
  const text = useScopedMessages('tag', messages);
  const interactive = Boolean(onClick) && !disabled;

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    if (disabled) return;
    onClick?.(event);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!interactive) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onClick?.(event as unknown as MouseEvent<HTMLElement>);
    }
  };

  const handleClose = (event: MouseEvent<HTMLElement>) => {
    event.stopPropagation();
    if (disabled) return;
    onClose?.(event);
  };

  return (
    <span
      {...rest}
      data-part="root"
      data-disabled={disabled ? '' : undefined}
      data-interactive={interactive ? '' : undefined}
      className={cx(
        'animal-tag',
        `animal-tag--${size}`,
        `animal-tag--${variant}`,
        color !== 'default' && `animal-tag--color-${color}`,
        className,
      )}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <span data-part="text" className="animal-tag__text">
        {children}
      </span>
      {closable && (
        <button
          type="button"
          data-part="close"
          className="animal-tag__close"
          aria-label={text.closeAria}
          disabled={disabled}
          onClick={handleClose}
        >
          ×
        </button>
      )}
    </span>
  );
}

Tag.displayName = 'Tag';

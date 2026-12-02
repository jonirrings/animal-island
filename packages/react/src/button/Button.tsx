'use client';

import { DonutIcon } from '@animal-island/react-icons';
import type { ComponentProps, ReactNode } from 'react';

import { cx } from '../internal/attrs.js';

export type ButtonType = 'primary' | 'default' | 'dashed' | 'text' | 'link';
export type ButtonSize = 'small' | 'middle' | 'large';
export type ButtonHTMLType = 'submit' | 'reset' | 'button';

export interface ButtonProps extends Omit<ComponentProps<'button'>, 'type'> {
  /** 按钮类型 */
  type?: ButtonType;
  /** 按钮尺寸 */
  size?: ButtonSize;
  /** 危险按钮 */
  danger?: boolean;
  /** 幽灵按钮（透明背景） */
  ghost?: boolean;
  /** 块级按钮 */
  block?: boolean;
  /** 加载状态；状态走 data-loading，不产生 --loading 类名 */
  loading?: boolean;
  /** 图标 */
  icon?: ReactNode;
  /** 原生 button type */
  htmlType?: ButtonHTMLType;
}

/**
 * Button —— L0。
 *
 * 类名顺序固定为 type → size → state 修饰（契约 button.ts）。
 * 不使用 forwardRef：React 19 里 ref 是普通 prop，ComponentProps<'button'> 已包含它。
 */
export function Button({
  type = 'default',
  size = 'middle',
  danger = false,
  ghost = false,
  block = false,
  loading = false,
  disabled = false,
  icon,
  htmlType = 'button',
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      type={htmlType}
      disabled={disabled}
      data-part="root"
      data-loading={loading ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cx(
        'animal-btn',
        `animal-btn--${type}`,
        `animal-btn--${size}`,
        danger && 'animal-btn--danger',
        ghost && 'animal-btn--ghost',
        block && 'animal-btn--block',
        className,
      )}
    >
      {loading ? (
        <span className="animal-btn__icon" data-part="loadingIcon" aria-hidden="true">
          <DonutIcon size={28} className="animal-btn__loading-icon" />
        </span>
      ) : icon != null ? (
        <span className="animal-btn__icon" data-part="icon">
          {icon}
        </span>
      ) : null}
      {children != null && (
        <span className="animal-btn__label" data-part="label">
          {children}
        </span>
      )}
    </button>
  );
}

Button.displayName = 'Button';

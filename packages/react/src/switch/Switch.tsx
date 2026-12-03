'use client';

import { isControlled } from '@animal-island/core';
import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react';

import { cx } from '../internal/attrs.js';

export type SwitchSize = 'small' | 'default';

export interface SwitchProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  /** 是否选中（受控） */
  checked?: boolean;
  /** 默认是否选中 */
  defaultChecked?: boolean;
  /** 尺寸 */
  size?: SwitchSize;
  /** 禁用 */
  disabled?: boolean;
  /** 加载状态 */
  loading?: boolean;
  /** 选中时文案 */
  checkedChildren?: ReactNode;
  /** 未选中时文案 */
  unCheckedChildren?: ReactNode;
  /** 变化回调 */
  onChange?: (checked: boolean) => void;
}

/**
 * Switch —— L1（tools/contracts/contracts/switch.ts）。
 *
 * root 是原生 button 且带 `role="switch"`：Space / Enter 由浏览器交给 click，
 * 与鼠标走同一条路径。loading 期间挡掉切换但不禁用按钮，避免焦点丢失。
 */
export function Switch({
  checked,
  defaultChecked = false,
  size = 'default',
  disabled = false,
  loading = false,
  checkedChildren,
  unCheckedChildren,
  onChange,
  className,
  ...rest
}: SwitchProps) {
  const [innerChecked, setInnerChecked] = useState(defaultChecked);
  const isChecked = isControlled(checked) ? checked : innerChecked;

  const toggle = () => {
    if (disabled || loading) return;
    const next = !isChecked;
    if (!isControlled(checked)) setInnerChecked(next);
    onChange?.(next);
  };

  return (
    <button
      {...rest}
      data-part="root"
      data-checked={isChecked ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      data-loading={loading ? '' : undefined}
      type="button"
      role="switch"
      aria-checked={isChecked}
      aria-busy={loading || undefined}
      disabled={disabled}
      className={cx('animal-switch', `animal-switch--${size}`, className)}
      onClick={toggle}
    >
      <span data-part="handle" className="animal-switch__handle">
        {loading && <span data-part="spinner" className="animal-switch__spinner" />}
      </span>
      <span data-part="inner" className="animal-switch__inner">
        {isChecked ? checkedChildren : unCheckedChildren}
      </span>
    </button>
  );
}

Switch.displayName = 'Switch';

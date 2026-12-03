'use client';

import { isControlled } from '@animal-island/core';
import { useId, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';

import { cx } from '../internal/attrs.js';

export type CheckboxSize = 'small' | 'middle' | 'large';

export interface CheckboxOption {
  /** 选项标签 */
  label: ReactNode;
  /** 选项值 */
  value: string | number;
  /** 是否禁用该选项 */
  disabled?: boolean;
}

export interface CheckboxProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange' | 'defaultValue'> {
  /** 选中的值列表（受控） */
  value?: Array<string | number>;
  /** 默认选中的值列表 */
  defaultValue?: Array<string | number>;
  /** 选项列表 */
  options: CheckboxOption[];
  /** 尺寸 */
  size?: CheckboxSize;
  /** 禁用整组 */
  disabled?: boolean;
  /** 布局方向 */
  direction?: 'horizontal' | 'vertical';
  /** 变化回调，参数是变更后的完整值列表 */
  onChange?: (values: Array<string | number>) => void;
}

/**
 * Checkbox —— L1（tools/contracts/contracts/checkbox.ts）。
 *
 * 一组选项共用一个值数组；受控由 `value !== undefined` 判定，
 * 勾选状态走 `data-checked`，组级与选项级禁用取或。
 */
export function Checkbox({
  value,
  defaultValue = [],
  options,
  size = 'middle',
  disabled = false,
  direction = 'horizontal',
  onChange,
  className,
  ...rest
}: CheckboxProps) {
  const [innerValue, setInnerValue] = useState<Array<string | number>>(defaultValue);
  const checked = isControlled(value) ? value : innerValue;
  const baseId = `animal-checkbox-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const toggle = (option: CheckboxOption) => {
    const optionDisabled = disabled || option.disabled === true;
    if (optionDisabled) return;

    const next = checked.includes(option.value)
      ? checked.filter((item) => item !== option.value)
      : [...checked, option.value];

    if (!isControlled(value)) setInnerValue(next);
    onChange?.(next);
  };

  return (
    <div
      {...rest}
      data-part="root"
      role="group"
      className={cx(
        'animal-checkbox',
        `animal-checkbox--${size}`,
        direction === 'vertical' && 'animal-checkbox--vertical',
        className,
      )}
    >
      {options.map((option, index) => {
        const isChecked = checked.includes(option.value);
        const isDisabled = disabled || option.disabled === true;
        const inputId = `${baseId}-${index}`;

        return (
          <label
            key={String(option.value)}
            data-part="item"
            data-checked={isChecked ? '' : undefined}
            data-disabled={isDisabled ? '' : undefined}
            className="animal-checkbox__item"
            htmlFor={inputId}
          >
            <span data-part="box" className="animal-checkbox__box">
              <input
                id={inputId}
                data-part="input"
                className="animal-checkbox__input"
                type="checkbox"
                checked={isChecked}
                disabled={isDisabled}
                onChange={() => toggle(option)}
              />
              <svg
                data-part="mark"
                className="animal-checkbox__mark"
                aria-hidden="true"
                viewBox="0 0 15 14"
                fill="none"
              >
                <path d="M2 8.36364L6.23077 12L13 2" />
              </svg>
            </span>
            <span data-part="label" className="animal-checkbox__label">
              {option.label}
            </span>
          </label>
        );
      })}
    </div>
  );
}

Checkbox.displayName = 'Checkbox';

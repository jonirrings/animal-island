'use client';

import { isControlled } from '@animal-island/core';
import {
  useId,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

import { cx } from '../internal/attrs.js';

export type RadioSize = 'small' | 'middle' | 'large';

export interface RadioOption {
  /** 选项标签 */
  label: ReactNode;
  /** 选项值 */
  value: string | number;
  /** 是否禁用该选项 */
  disabled?: boolean;
}

export interface RadioProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange' | 'defaultValue'> {
  /** 选中的值（受控） */
  value?: string | number;
  /** 默认选中的值 */
  defaultValue?: string | number;
  /** 选项列表 */
  options: RadioOption[];
  /** 尺寸 */
  size?: RadioSize;
  /** 禁用整组 */
  disabled?: boolean;
  /** 布局方向 */
  direction?: 'horizontal' | 'vertical';
  /** 变化回调 */
  onChange?: (value: string | number) => void;
}

/**
 * Radio —— L1（tools/contracts/contracts/radio.ts）。
 *
 * 整组是一个原生 radio group：同 name、roving tabindex、方向键选中并循环。
 * 未选中时第一项进入 Tab 序列。
 */
export function Radio({
  value,
  defaultValue,
  options,
  size = 'middle',
  disabled = false,
  direction = 'horizontal',
  onChange,
  className,
  ...rest
}: RadioProps) {
  const [innerValue, setInnerValue] = useState<string | number | undefined>(defaultValue);
  const checked = isControlled(value) ? value : innerValue;
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const baseId = `animal-radio-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const commit = (option: RadioOption) => {
    if (disabled || option.disabled === true) return;
    if (!isControlled(value)) setInnerValue(option.value);
    onChange?.(option.value);
  };

  /** 方向键在「未禁用」的选项之间移动并立即选中，两端循环。 */
  const move = (from: number, step: 1 | -1) => {
    const enabled = options
      .map((option, index) => ({ option, index }))
      .filter((entry) => !(disabled || entry.option.disabled === true));
    if (enabled.length === 0) return;

    const current = enabled.findIndex((entry) => entry.index === from);
    const nextIndex =
      current === -1
        ? 0
        : (current + step + enabled.length) % enabled.length;
    const target = enabled[nextIndex];

    commit(target.option);
    inputs.current[target.index]?.focus();
  };

  /**
   * roving tabindex 的落点：命中的选项未禁用就用它，否则用第一个可用项。
   *
   * 契约「未选中时是第一项」按「没有选项匹配当前值」理解：`value` 为空串
   * 或命中不到的旧值时同样没有选中项；命中的项被禁用时也必须回落，
   * 否则整组没有任何 Tab 停靠点，键盘用户进不来。
   */
  const disabledOf = (option: RadioOption) => disabled || option.disabled === true;
  const matchedIndex = options.findIndex((option) => option.value === checked);
  const tabStopIndex =
    matchedIndex !== -1 && !disabledOf(options[matchedIndex])
      ? matchedIndex
      : options.findIndex((option) => !disabledOf(option));

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>, index: number) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      move(index, 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      move(index, -1);
    }
  };

  return (
    <div
      {...rest}
      data-part="root"
      role="radiogroup"
      className={cx(
        'animal-radio',
        `animal-radio--${size}`,
        direction === 'vertical' && 'animal-radio--vertical',
        className,
      )}
    >
      {options.map((option, index) => {
        const isChecked = checked === option.value;
        const isDisabled = disabled || option.disabled === true;
        const inputId = `${baseId}-${index}`;
        const isTabStop = index === tabStopIndex;

        return (
          <label
            key={String(option.value)}
            data-part="item"
            data-checked={isChecked ? '' : undefined}
            data-disabled={isDisabled ? '' : undefined}
            className="animal-radio__item"
            htmlFor={inputId}
          >
            <input
              ref={(element) => {
                inputs.current[index] = element;
              }}
              id={inputId}
              data-part="input"
              className="animal-radio__input"
              type="radio"
              name={baseId}
              checked={isChecked}
              disabled={isDisabled}
              tabIndex={!isDisabled && isTabStop ? 0 : -1}
              onChange={() => commit(option)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            />
            <span data-part="dot" className="animal-radio__dot" aria-hidden="true" />
            <span data-part="label" className="animal-radio__label">
              {option.label}
            </span>
          </label>
        );
      })}
    </div>
  );
}

Radio.displayName = 'Radio';

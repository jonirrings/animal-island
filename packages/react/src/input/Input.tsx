'use client';

import { isControlled, resolveValue } from '@animal-island/core';
import {
  useCallback,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentPropsWithoutRef,
  type ReactNode,
  type Ref,
} from 'react';

import { cx } from '../internal/attrs.js';
import { useScopedMessages } from '../internal/environment.js';
import type { DeepPartial, Messages } from '@animal-island/messages';

export type InputSize = 'small' | 'middle' | 'large';
export type InputStatus = 'error' | 'warning';

export interface InputProps
  extends Omit<
    ComponentPropsWithoutRef<'input'>,
    'size' | 'prefix' | 'value' | 'defaultValue' | 'onChange' | 'children'
  > {
  /** 受控值；不传即为非受控 */
  value?: string;
  /** 非受控初值 */
  defaultValue?: string;
  /** 尺寸 */
  size?: InputSize;
  /** 前缀内容 */
  prefix?: ReactNode;
  /** 后缀内容 */
  suffix?: ReactNode;
  /** 允许清除 */
  allowClear?: boolean;
  /** 校验状态 */
  status?: InputStatus;
  /** 显示底部投影 */
  shadow?: boolean;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['input']>;
  /** 值变化；语义是「值变了」，不是 DOM change 事件 */
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  /** 清除回调 */
  onClear?: () => void;
  /** 使用方 ref；与内部 ref 合并，两者都拿到同一个 input 元素（§6.7 第 4 条） */
  ref?: Ref<HTMLInputElement>;
}

/**
 * Input —— L1（tools/contracts/contracts/input.ts）。
 *
 * 受控/非受控走 core 的同一套解析（§6.3）。清除时派发真实 input 事件，
 * 与用户输入走同一条变更通道，避免手搓假事件丢 target / preventDefault。
 */
export function Input({
  value,
  defaultValue = '',
  size = 'middle',
  prefix,
  suffix,
  allowClear = false,
  status,
  shadow = false,
  disabled = false,
  onChange,
  onClear,
  messages,
  className,
  ref,
  ...rest
}: InputProps) {
  const [innerValue, setInnerValue] = useState(defaultValue);
  const controlled = isControlled(value);
  const currentValue = resolveValue(value, innerValue);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const text = useScopedMessages('input', messages);

  const handleChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      if (!controlled) setInnerValue(event.target.value);
      onChange?.(event);
    },
    [controlled, onChange],
  );

  const handleClear = useCallback(() => {
    if (!controlled) setInnerValue('');
    onClear?.();

    const input = inputRef.current;
    if (!input) return;

    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value',
    )?.set;
    setter?.call(input, '');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, [controlled, onClear]);

  const showClear = allowClear && currentValue !== '' && !disabled;

  return (
    <span
      data-part="root"
      data-disabled={disabled ? '' : undefined}
      data-shadow={shadow ? '' : undefined}
      data-status={status}
      className={cx('animal-input', `animal-input--${size}`, className)}
    >
      {prefix != null && (
        <span data-part="prefix" className="animal-input__prefix">
          {prefix}
        </span>
      )}
      <input
        {...rest}
        ref={(element) => {
          inputRef.current = element;
          if (typeof ref === 'function') ref(element);
          else if (ref) ref.current = element;
        }}
        data-part="input"
        className="animal-input__inner"
        value={currentValue}
        disabled={disabled}
        onChange={handleChange}
        aria-invalid={status === 'error' ? 'true' : undefined}
      />
      {showClear && (
        <button
          type="button"
          data-part="clear"
          className="animal-input__clear"
          aria-label={text.clearAria}
          onClick={handleClear}
        >
          ×
        </button>
      )}
      {suffix != null && (
        <span data-part="suffix" className="animal-input__suffix">
          {suffix}
        </span>
      )}
    </span>
  );
}

Input.displayName = 'Input';

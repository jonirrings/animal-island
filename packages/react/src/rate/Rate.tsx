'use client';

import { isControlled } from '@animal-island/core';
import {
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';

import { StarIcon } from '@animal-island/react-icons';

import { cx } from '../internal/attrs.js';

export type RateSize = 'small' | 'middle' | 'large';

export interface RateProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange' | 'defaultValue'> {
  /** 当前评分（受控） */
  value?: number;
  /** 默认评分（非受控） */
  defaultValue?: number;
  /** 星星总数 */
  count?: number;
  /** 尺寸 */
  size?: RateSize;
  /** 只读，仅展示不可交互 */
  readonly?: boolean;
  /** 再次点击同一颗星时清空评分，默认开启 */
  allowClear?: boolean;
  /** 评分变化回调，清空时为 0 */
  onChange?: (value: number) => void;
}

/** 把任意评分夹取成 [0, count] 的整数：小数就近取整，超出范围直接夹取。 */
const toStarCount = (value: number, count: number) => Math.min(count, Math.max(0, Math.round(value)));

/**
 * Rate —— L1（tools/contracts/contracts/rate.ts）。
 *
 * 每颗星是一个 radio，整组是 radiogroup；悬停只改视觉，鼠标离开回到已提交值。
 * 键盘下限为 1（不归零），归零只留给「再次点击同一颗星」。
 */
export function Rate({
  value,
  defaultValue = 0,
  count = 5,
  size = 'middle',
  readonly = false,
  allowClear = true,
  onChange,
  className,
  onMouseLeave,
  ...rest
}: RateProps) {
  const [innerValue, setInnerValue] = useState(() => toStarCount(defaultValue, count));
  const [hoverValue, setHoverValue] = useState(0);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  const checked = toStarCount(isControlled(value) ? value : innerValue, count);

  const commit = (next: number) => {
    if (readonly) return;
    const clamped = toStarCount(next, count);
    if (!isControlled(value)) setInnerValue(clamped);
    onChange?.(clamped);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (readonly) return;

    let next: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      next = Math.min(count, checked + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      next = Math.max(1, checked - 1);
    } else if (event.key === 'Home') {
      next = 1;
    } else if (event.key === 'End') {
      next = count;
    }
    if (next === null) return;

    event.preventDefault();
    // 键盘选择也要收起悬停预览，否则鼠标停在旧星星上会盖住新评分。
    setHoverValue(0);
    commit(next);
    inputs.current[next - 1]?.focus();
  };

  const handleMouseLeave = (event: MouseEvent<HTMLDivElement>) => {
    setHoverValue(0);
    onMouseLeave?.(event);
  };

  const visible = hoverValue > 0 ? hoverValue : checked;

  return (
    <div
      {...rest}
      data-part="root"
      role="radiogroup"
      aria-readonly={readonly || undefined}
      className={cx('animal-rate', `animal-rate--${size}`, className)}
      data-readonly={readonly ? '' : undefined}
      onKeyDown={handleKeyDown}
      onMouseLeave={handleMouseLeave}
    >
      {Array.from({ length: count }, (_, index) => {
        const starValue = index + 1;
        const isActive = index < visible;
        const isChecked = checked === starValue;
        // 未评分时第一颗星进入 Tab 序列。
        const isTabStop = checked > 0 ? isChecked : index === 0;

        return (
          <label
            key={starValue}
            data-part="item"
            data-active={isActive ? '' : undefined}
            className="animal-rate__item"
            onMouseEnter={readonly ? undefined : () => setHoverValue(starValue)}
          >
            <input
              ref={(element) => {
                inputs.current[index] = element;
              }}
              data-part="input"
              className="animal-rate__input"
              type="radio"
              checked={isChecked}
              disabled={readonly}
              tabIndex={!readonly && isTabStop ? 0 : -1}
              aria-label={`${starValue} 星`}
              onChange={() => commit(starValue)}
              onClick={() => {
                if (allowClear && checked === starValue) commit(0);
              }}
            />
            <span data-part="star" className="animal-rate__star" aria-hidden="true">
              <StarIcon className="animal-rate__icon" aria-hidden="true" />
            </span>
          </label>
        );
      })}
    </div>
  );
}

Rate.displayName = 'Rate';

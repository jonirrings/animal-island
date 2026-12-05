import { isControlled } from '@animal-island/core';
import { StarIcon } from '@animal-island/solid-icons';
import { For, createMemo, createSignal, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

export type RateSize = 'small' | 'middle' | 'large';

export interface RateProps
  extends Omit<
    JSX.HTMLAttributes<HTMLDivElement>,
    'class' | 'children' | 'onChange' | 'defaultValue' | 'onMouseLeave'
  > {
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
  /** 鼠标离开根元素 */
  onMouseLeave?: (event: MouseEvent) => void;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/** 把任意评分夹取成 [0, count] 的整数：小数就近取整，超出范围直接夹取。 */
const toStarCount = (value: number, count: number) =>
  Math.min(count, Math.max(0, Math.round(value)));

/**
 * Rate —— L1（tools/contracts/contracts/rate.ts）。
 *
 * 每颗星是一个 radio，整组是 radiogroup；悬停只改视觉，鼠标离开回到已提交值。
 * 键盘下限为 1（不归零），归零只留给「再次点击同一颗星」。
 */
export function Rate(props: RateProps): JSX.Element {
  const rest = omit(
    props,
    'value',
    'defaultValue',
    'count',
    'size',
    'readonly',
    'allowClear',
    'onChange',
    'onMouseLeave',
    'class',
  );

  const count = () => props.count ?? 5;

  const [innerValue, setInnerValue] = createSignal(toStarCount(props.defaultValue ?? 0, count()));
  const [hoverValue, setHoverValue] = createSignal(0);

  const controlled = createMemo(() => isControlled(props.value));
  const checked = createMemo(() =>
    toStarCount(controlled() ? (props.value ?? 0) : innerValue(), count()),
  );
  const visible = createMemo(() => (hoverValue() > 0 ? hoverValue() : checked()));
  const stars = createMemo(() =>
    Array.from({ length: Math.max(0, count()) }, (_, index) => index + 1),
  );

  const inputs: Array<HTMLInputElement | undefined> = [];

  const rootClass = createMemo(() =>
    ['animal-rate', `animal-rate--${props.size ?? 'middle'}`, props.class ?? '']
      .filter(Boolean)
      .join(' '),
  );

  function commit(next: number) {
    if (props.readonly) return;

    const clamped = toStarCount(next, count());
    if (!controlled()) setInnerValue(clamped);
    props.onChange?.(clamped);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (props.readonly) return;

    let next: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      next = Math.min(count(), checked() + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      next = Math.max(1, checked() - 1);
    } else if (event.key === 'Home') {
      next = 1;
    } else if (event.key === 'End') {
      next = count();
    }
    if (next === null) return;

    event.preventDefault();
    // 键盘选择也要收起悬停预览，否则鼠标停在旧星星上会盖住新评分。
    setHoverValue(0);
    commit(next);
    inputs[next - 1]?.focus();
  }

  function handleMouseLeave(event: MouseEvent) {
    setHoverValue(0);
    props.onMouseLeave?.(event);
  }

  return (
    <div
      {...rest}
      data-part="root"
      role="radiogroup"
      aria-readonly={props.readonly ? 'true' : undefined}
      data-readonly={props.readonly ? '' : undefined}
      class={rootClass()}
      onKeyDown={handleKeyDown}
      onMouseLeave={handleMouseLeave}
    >
      <For each={stars()}>
        {(starValue, index) => {
          const isActive = () => index() < visible();
          const isChecked = () => checked() === starValue;
          // 未评分时第一颗星进入 Tab 序列。
          const isTabStop = () => (checked() > 0 ? isChecked() : index() === 0);

          return (
            <label
              data-part="item"
              data-active={isActive() ? '' : undefined}
              class="animal-rate__item"
              onMouseEnter={
                props.readonly ? undefined : () => setHoverValue(starValue)
              }
            >
              <input
                ref={(element) => {
                  inputs[index()] = element;
                }}
                data-part="input"
                class="animal-rate__input"
                type="radio"
                checked={isChecked()}
                disabled={props.readonly}
                tabindex={!props.readonly && isTabStop() ? 0 : -1}
                aria-label={`${starValue} 星`}
                onClick={() => {
                  if (props.allowClear !== false && checked() === starValue) commit(0);
                  else commit(starValue);
                }}
              />
              <span data-part="splash" class="animal-rate__splash" aria-hidden="true" />
              <span data-part="star" class="animal-rate__star" aria-hidden="true">
                <StarIcon class="animal-rate__icon" aria-hidden="true" />
              </span>
            </label>
          );
        }}
      </For>
    </div>
  );
}

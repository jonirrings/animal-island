import { isControlled } from '@animal-island/core';
import { For, createMemo, createSignal, createUniqueId, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

export type CheckboxSize = 'small' | 'middle' | 'large';
export type CheckboxDirection = 'horizontal' | 'vertical';

export interface CheckboxOption {
  /** 选项标签 */
  label: JSX.Element;
  /** 选项值 */
  value: string | number;
  /** 是否禁用该选项 */
  disabled?: boolean;
}

export interface CheckboxProps
  extends Omit<
    JSX.HTMLAttributes<HTMLDivElement>,
    'class' | 'children' | 'onChange' | 'defaultValue'
  > {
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
  direction?: CheckboxDirection;
  /** 变化回调，参数是变更后的完整值列表 */
  onChange?: (values: Array<string | number>) => void;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/**
 * Checkbox —— L1（tools/contracts/contracts/checkbox.ts）。
 *
 * 一组选项共用一个值数组；受控由 `value !== undefined` 判定，
 * 勾选状态走 `data-checked`，组级与选项级禁用取或。
 */
export function Checkbox(props: CheckboxProps): JSX.Element {
  const rest = omit(
    props,
    'value',
    'defaultValue',
    'options',
    'size',
    'disabled',
    'direction',
    'onChange',
    'class',
  );

  const [innerValue, setInnerValue] = createSignal<Array<string | number>>(
    props.defaultValue ?? [],
  );

  const controlled = createMemo(() => isControlled(props.value));
  const checked = createMemo<Array<string | number>>(() =>
    controlled() ? (props.value ?? []) : innerValue(),
  );

  const instanceId = createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '') || 'id';
  const inputId = (index: number) => `animal-checkbox-${instanceId}-${index}`;

  const rootClass = createMemo(() =>
    [
      'animal-checkbox',
      `animal-checkbox--${props.size ?? 'middle'}`,
      props.direction === 'vertical' ? 'animal-checkbox--vertical' : '',
      props.class ?? '',
    ]
      .filter(Boolean)
      .join(' '),
  );

  function toggle(option: CheckboxOption) {
    if (props.disabled || option.disabled === true) return;

    const current = checked();
    const next = current.includes(option.value)
      ? current.filter((item) => item !== option.value)
      : [...current, option.value];

    if (!controlled()) setInnerValue(next);
    props.onChange?.(next);
  }

  return (
    <div {...rest} data-part="root" role="group" class={rootClass()}>
      <For each={props.options}>
        {(option, index) => {
          const isChecked = () => checked().includes(option.value);
          const isDisabled = () => props.disabled === true || option.disabled === true;
          const id = () => inputId(index());

          return (
            <label
              data-part="item"
              data-checked={isChecked() ? '' : undefined}
              data-disabled={isDisabled() ? '' : undefined}
              class="animal-checkbox__item"
              for={id()}
            >
              <span data-part="box" class="animal-checkbox__box">
                <input
                  id={id()}
                  data-part="input"
                  class="animal-checkbox__input"
                  type="checkbox"
                  checked={isChecked()}
                  disabled={isDisabled()}
                  onChange={() => toggle(option)}
                />
                <svg
                  data-part="mark"
                  class="animal-checkbox__mark"
                  aria-hidden="true"
                  viewBox="0 0 15 14"
                  fill="none"
                >
                  <path d="M2 8.36364L6.23077 12L13 2" />
                </svg>
              </span>
              <span data-part="label" class="animal-checkbox__label">
                {option.label}
              </span>
            </label>
          );
        }}
      </For>
    </div>
  );
}

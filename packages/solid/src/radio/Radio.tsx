import { isControlled } from '@animal-island/core';
import { For, createMemo, createSignal, createUniqueId, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

export type RadioSize = 'small' | 'middle' | 'large';
export type RadioDirection = 'horizontal' | 'vertical';

export interface RadioOption {
  /** 选项标签 */
  label: JSX.Element;
  /** 选项值 */
  value: string | number;
  /** 是否禁用该选项 */
  disabled?: boolean;
}

export interface RadioProps
  extends Omit<
    JSX.HTMLAttributes<HTMLDivElement>,
    'class' | 'children' | 'onChange' | 'defaultValue'
  > {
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
  direction?: RadioDirection;
  /** 变化回调 */
  onChange?: (value: string | number) => void;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/**
 * Radio —— L1（tools/contracts/contracts/radio.ts）。
 *
 * 整组是一个原生 radio group：同 name、roving tabindex、方向键选中并循环。
 * 未选中时第一项进入 Tab 序列。
 */
export function Radio(props: RadioProps): JSX.Element {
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

  const [innerValue, setInnerValue] = createSignal<string | number | undefined>(
    props.defaultValue,
  );

  const controlled = createMemo(() => isControlled(props.value));
  const checked = createMemo<string | number | undefined>(() =>
    controlled() ? props.value : innerValue(),
  );

  const inputs: Array<HTMLInputElement | undefined> = [];

  const instanceId = createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '') || 'id';
  const groupName = `animal-radio-${instanceId}`;
  const inputId = (index: number) => `${groupName}-${index}`;

  const rootClass = createMemo(() =>
    [
      'animal-radio',
      `animal-radio--${props.size ?? 'middle'}`,
      props.direction === 'vertical' ? 'animal-radio--vertical' : '',
      props.class ?? '',
    ]
      .filter(Boolean)
      .join(' '),
  );

  const disabledOf = (option: RadioOption) => props.disabled === true || option.disabled === true;

  /**
   * roving tabindex 的落点：命中的选项未禁用就用它，否则第一个可用项。
   * 与 React / Vue / Svelte 同一语义，避免命中项被禁用时整组失去 Tab 停靠点。
   */
  const tabStopIndex = createMemo(() => {
    const matched = props.options.findIndex((option) => option.value === checked());
    if (matched !== -1 && !disabledOf(props.options[matched])) return matched;
    return props.options.findIndex((option) => !disabledOf(option));
  });

  function commit(option: RadioOption) {
    if (props.disabled || option.disabled === true) return;
    if (!controlled()) setInnerValue(option.value);
    props.onChange?.(option.value);
  }

  /** 方向键在「未禁用」的选项之间移动并立即选中，两端循环。 */
  function move(from: number, step: 1 | -1) {
    const enabled = props.options
      .map((option, index) => ({ option, index }))
      .filter((entry) => !(props.disabled === true || entry.option.disabled === true));
    if (enabled.length === 0) return;

    const current = enabled.findIndex((entry) => entry.index === from);
    const nextIndex = current === -1 ? 0 : (current + step + enabled.length) % enabled.length;
    const target = enabled[nextIndex];

    commit(target.option);
    inputs[target.index]?.focus();
  }

  function handleKeyDown(event: KeyboardEvent, index: number) {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      move(index, 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      move(index, -1);
    }
  }

  return (
    <div {...rest} data-part="root" role="radiogroup" class={rootClass()}>
      <For each={props.options}>
        {(option, index) => {
          const isChecked = () => checked() === option.value;
          const isDisabled = () => props.disabled === true || option.disabled === true;
          // roving tabindex：只有选中项（或未选中时的第一项）在 Tab 序列里。
          // roving tabindex 的落点：命中的选项未禁用就用它，否则第一个可用项
          // （与 React / Vue / Svelte 同一语义，避免整组失去 Tab 停靠点）。
          const isTabStop = () => index() === tabStopIndex();
          const id = () => inputId(index());

          return (
            <label
              data-part="item"
              data-checked={isChecked() ? '' : undefined}
              data-disabled={isDisabled() ? '' : undefined}
              class="animal-radio__item"
              for={id()}
            >
              <input
                ref={(element) => {
                  inputs[index()] = element;
                }}
                id={id()}
                data-part="input"
                class="animal-radio__input"
                type="radio"
                name={groupName}
                checked={isChecked()}
                disabled={isDisabled()}
                tabindex={!isDisabled() && isTabStop() ? 0 : -1}
                onChange={() => commit(option)}
                onKeyDown={(event) => handleKeyDown(event, index())}
              />
              <span data-part="dot" class="animal-radio__dot" aria-hidden="true" />
              <span data-part="label" class="animal-radio__label">
                {option.label}
              </span>
            </label>
          );
        }}
      </For>
    </div>
  );
}

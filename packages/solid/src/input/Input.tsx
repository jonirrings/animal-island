import { isControlled, resolveValue } from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import { createMemo, createSignal, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

import { useScopedMessages } from '../internal/environment.js';

export type InputSize = 'small' | 'middle' | 'large';
export type InputStatus = 'error' | 'warning';

export interface InputProps
  extends Omit<
    JSX.InputHTMLAttributes<HTMLInputElement>,
    'size' | 'value' | 'prefix' | 'onChange'
  > {
  /** 受控值；不传即为非受控 */
  value?: string;
  /** 非受控初值 */
  defaultValue?: string;
  /** 尺寸 */
  size?: InputSize;
  /** 前缀内容 */
  prefix?: JSX.Element;
  /** 后缀内容 */
  suffix?: JSX.Element;
  /** 允许清除 */
  allowClear?: boolean;
  /** 校验状态 */
  status?: InputStatus;
  /** 显示底部投影 */
  shadow?: boolean;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['input']>;
  /** 值变化；语义是「值变了」 */
  onChange?: (value: string, event: Event) => void;
  /** 清除回调 */
  onClear?: () => void;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/**
 * Input —— L1（tools/contracts/contracts/input.ts）。
 *
 * Solid 绑定 onInput（不是原生 change，后者只在失焦触发），与 §6.3 的「变更」语义一致。
 */
export function Input(props: InputProps): JSX.Element {
  const rest = omit(
    props,
    'value',
    'defaultValue',
    'size',
    'prefix',
    'suffix',
    'allowClear',
    'status',
    'shadow',
    'messages',
    'onChange',
    'onClear',
    'class',
  );

  const [innerValue, setInnerValue] = createSignal(props.defaultValue ?? '');
  const [element, setElement] = createSignal<HTMLInputElement>();

  const controlled = createMemo(() => isControlled(props.value));
  const currentValue = createMemo(() => resolveValue(props.value, innerValue()));
  const text = useScopedMessages('input', () => props.messages);

  const showClear = createMemo(
    () => Boolean(props.allowClear) && currentValue() !== '' && !props.disabled,
  );

  const rootClass = createMemo(() =>
    ['animal-input', `animal-input--${props.size ?? 'middle'}`, props.class ?? '']
      .filter(Boolean)
      .join(' '),
  );

  function handleInput(event: Event) {
    const next = (event.target as HTMLInputElement).value;
    if (!controlled()) setInnerValue(next);
    props.onChange?.(next, event);
  }

  function handleClear() {
    if (!controlled()) setInnerValue('');
    props.onClear?.();

    // 派发真实 input 事件，让 change 走与用户输入同一条通道（契约 input.ts）
    const input = element();
    if (!input) return;

    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value',
    )?.set;
    setter?.call(input, '');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  return (
    <span
      class={rootClass()}
      data-part="root"
      data-disabled={props.disabled ? '' : undefined}
      data-shadow={props.shadow ? '' : undefined}
      data-status={props.status}
    >
      {props.prefix !== undefined ? (
        <span class="animal-input__prefix" data-part="prefix">
          {props.prefix}
        </span>
      ) : null}

      <input
        {...rest}
        ref={setElement}
        class="animal-input__inner"
        data-part="input"
        value={currentValue()}
        onInput={handleInput}
        aria-invalid={props.status === 'error' ? 'true' : undefined}
      />

      {showClear() ? (
        <button
          type="button"
          class="animal-input__clear"
          data-part="clear"
          aria-label={text().clearAria}
          onClick={handleClear}
        >
          ×
        </button>
      ) : null}

      {props.suffix !== undefined ? (
        <span class="animal-input__suffix" data-part="suffix">
          {props.suffix}
        </span>
      ) : null}
    </span>
  );
}

import { isControlled } from '@animal-island/core';
import { createMemo, createSignal, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

export type SwitchSize = 'small' | 'default';

export interface SwitchProps
  extends Omit<
    JSX.ButtonHTMLAttributes<HTMLButtonElement>,
    'class' | 'children' | 'onChange'
  > {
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
  checkedChildren?: JSX.Element;
  /** 未选中时文案 */
  unCheckedChildren?: JSX.Element;
  /** 变化回调 */
  onChange?: (checked: boolean) => void;
  /** 无障碍标签，映射到 aria-label */
  ariaLabel?: string;
  /** 无障碍标签引用，映射到 aria-labelledby */
  ariaLabelledby?: string;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/**
 * Switch —— L1（tools/contracts/contracts/switch.ts）。
 *
 * root 是原生 button 且带 `role="switch"`：Space / Enter 由浏览器交给 click，
 * 与鼠标走同一条路径。loading 期间挡掉切换但不禁用按钮，避免焦点丢失。
 */
export function Switch(props: SwitchProps): JSX.Element {
  const rest = omit(
    props,
    'checked',
    'defaultChecked',
    'size',
    'disabled',
    'loading',
    'checkedChildren',
    'unCheckedChildren',
    'onChange',
    'ariaLabel',
    'ariaLabelledby',
    'class',
  );

  const [innerChecked, setInnerChecked] = createSignal(props.defaultChecked === true);

  const controlled = createMemo(() => isControlled(props.checked));
  const isChecked = createMemo(() => (controlled() ? props.checked === true : innerChecked()));

  const rootClass = createMemo(() =>
    [
      'animal-switch',
      `animal-switch--${props.size ?? 'default'}`,
      props.class ?? '',
    ]
      .filter(Boolean)
      .join(' '),
  );

  const ariaLabel = () => props.ariaLabel ?? props['aria-label'];
  const ariaLabelledby = () => props.ariaLabelledby ?? props['aria-labelledby'];

  function toggle() {
    if (props.disabled || props.loading) return;
    const next = !isChecked();
    if (!controlled()) setInnerChecked(next);
    props.onChange?.(next);
  }

  return (
    <button
      {...rest}
      data-part="root"
      data-checked={isChecked() ? '' : undefined}
      data-disabled={props.disabled ? '' : undefined}
      data-loading={props.loading ? '' : undefined}
      type="button"
      role="switch"
      aria-checked={isChecked() ? 'true' : 'false'}
      aria-busy={props.loading ? 'true' : undefined}
      aria-label={ariaLabel()}
      aria-labelledby={ariaLabelledby()}
      disabled={props.disabled}
      class={rootClass()}
      onClick={toggle}
    >
      <span data-part="handle" class="animal-switch__handle">
        {props.loading ? (
          <span data-part="spinner" class="animal-switch__spinner" />
        ) : null}
      </span>
      <span data-part="inner" class="animal-switch__inner">
        {isChecked() ? props.checkedChildren : props.unCheckedChildren}
      </span>
    </button>
  );
}

import { DonutIcon } from '@animal-island/solid-icons';
import { createMemo, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

export type ButtonType = 'primary' | 'default' | 'dashed' | 'text' | 'link';
export type ButtonSize = 'small' | 'middle' | 'large';
export type ButtonHTMLType = 'submit' | 'reset' | 'button';

/**
 * Button 的 props。
 *
 * 与 React 版一样接受原生 button 属性（onClick / id / aria-* 等），
 * 但视觉 `type` 与原生 `type` 重名，原生 type 走 `htmlType`。
 * Solid 的 class 不叫 className。
 */
export interface ButtonProps
  extends Omit<JSX.ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'class' | 'children'> {
  /** 按钮类型 */
  type?: ButtonType;
  /** 按钮尺寸 */
  size?: ButtonSize;
  /** 危险按钮 */
  danger?: boolean;
  /** 幽灵按钮（透明背景） */
  ghost?: boolean;
  /** 块级按钮 */
  block?: boolean;
  /** 加载状态；状态走 data-loading，不产生 --loading 类名 */
  loading?: boolean;
  /** 图标 */
  icon?: JSX.Element;
  /** 原生 button type */
  htmlType?: ButtonHTMLType;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
  children?: JSX.Element;
}

/**
 * Button —— L0。
 *
 * 类名顺序固定为 type → size → danger → ghost → block（契约 button.ts），
 * 使用方 class 排最后。状态只走 data-*，不输出 is-* / --loading 类。
 */
export function Button(props: ButtonProps): JSX.Element {
  const rest = omit(
    props,
    'type',
    'size',
    'danger',
    'ghost',
    'block',
    'loading',
    'disabled',
    'icon',
    'htmlType',
    'class',
    'children',
  );

  // 用 memo 拼成一个字符串，而不是 class 对象：classList.add/remove 在状态切换时
  // 会改变 token 顺序，而契约要求修饰符顺序固定、可直接做全量字符串断言。
  const classes = createMemo(() => {
    const names = [
      'animal-btn',
      `animal-btn--${props.type ?? 'default'}`,
      `animal-btn--${props.size ?? 'middle'}`,
    ];
    if (props.danger) names.push('animal-btn--danger');
    if (props.ghost) names.push('animal-btn--ghost');
    if (props.block) names.push('animal-btn--block');
    if (props.class) names.push(props.class);
    return names.join(' ');
  });

  return (
    <button
      {...rest}
      type={props.htmlType ?? 'button'}
      disabled={props.disabled}
      data-part="root"
      data-loading={props.loading ? '' : undefined}
      data-disabled={props.disabled ? '' : undefined}
      class={classes()}
    >
      {props.loading ? (
        <span class="animal-btn__icon" data-part="loadingIcon" aria-hidden="true">
          <DonutIcon size={28} class="animal-btn__loading-icon" />
        </span>
      ) : props.icon != null ? (
        <span class="animal-btn__icon" data-part="icon">
          {props.icon}
        </span>
      ) : null}
      {props.children != null ? (
        <span class="animal-btn__label" data-part="label">
          {props.children}
        </span>
      ) : null}
    </button>
  );
}

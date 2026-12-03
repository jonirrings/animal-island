import type { DeepPartial, Messages } from '@animal-island/messages';
import { createMemo, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

import { useScopedMessages } from '../internal/environment.js';

export type TagSize = 'small' | 'medium' | 'large';
export type TagVariant = 'solid' | 'outlined' | 'dashed' | 'soft';
export type TagColor =
  | 'default'
  | 'app-pink'
  | 'purple'
  | 'app-blue'
  | 'app-yellow'
  | 'app-orange'
  | 'app-teal'
  | 'app-green'
  | 'app-red'
  | 'lime-green'
  | 'yellow-green'
  | 'brown'
  | 'warm-peach-pink';

export interface TagProps extends Omit<JSX.HTMLAttributes<HTMLSpanElement>, 'class' | 'children' | 'onClick' | 'onClose'> {
  /** 尺寸 */
  size?: TagSize;
  /** 风格变体 */
  variant?: TagVariant;
  /** 颜色，与 Card / Badge 同色板 */
  color?: TagColor;
  /** 是否可关闭 */
  closable?: boolean;
  /** 禁用状态 */
  disabled?: boolean;
  /** 点击回调，传入后标签可点击 */
  onClick?: (event: MouseEvent) => void;
  /** 关闭回调 */
  onClose?: (event: MouseEvent) => void;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['tag']>;
  children?: JSX.Element;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/**
 * Tag —— L0（tools/contracts/contracts/tag.ts）。
 *
 * 类名顺序固定：块 → size → variant → color；状态用 data-disabled / data-interactive。
 */
export function Tag(props: TagProps): JSX.Element {
  const rest = omit(
    props,
    'size',
    'variant',
    'color',
    'closable',
    'disabled',
    'onClick',
    'onClose',
    'messages',
    'class',
  );

  const text = useScopedMessages('tag', () => props.messages);

  const interactive = createMemo(() => Boolean(props.onClick) && !props.disabled);

  const rootClass = createMemo(() =>
    [
      'animal-tag',
      `animal-tag--${props.size ?? 'medium'}`,
      `animal-tag--${props.variant ?? 'soft'}`,
      props.color && props.color !== 'default' ? `animal-tag--color-${props.color}` : '',
      props.class ?? '',
    ]
      .filter(Boolean)
      .join(' '),
  );

  const handleClick = (event: MouseEvent) => {
    if (props.disabled) return;
    props.onClick?.(event);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (!interactive()) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      props.onClick?.(event as unknown as MouseEvent);
    }
  };

  const handleClose = (event: MouseEvent) => {
    event.stopPropagation();
    if (props.disabled) return;
    props.onClose?.(event);
  };

  return (
    <span
      {...rest}
      class={rootClass()}
      data-part="root"
      data-disabled={props.disabled ? '' : undefined}
      data-interactive={interactive() ? '' : undefined}
      role={interactive() ? 'button' : undefined}
      tabindex={interactive() ? 0 : undefined}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <span data-part="text" class="animal-tag__text">
        {props.children}
      </span>
      {props.closable ? (
        <button
          type="button"
          data-part="close"
          class="animal-tag__close"
          aria-label={text().closeAria}
          disabled={props.disabled}
          onClick={handleClose}
        >
          ×
        </button>
      ) : null}
    </span>
  );
}

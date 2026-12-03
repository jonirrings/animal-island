import { Show, createMemo } from 'solid-js';
import type { JSX } from '@solidjs/web';

export type TitleSize = 'small' | 'middle' | 'large';

export type TitleColor =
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

export type TitleVariant = 'ribbon' | 'layer' | 'tab';

export interface TitleProps {
  /** 尺寸 */
  size?: TitleSize;
  /** 配色，与 Card 同名色板 */
  color?: TitleColor;
  /** 视觉变体：ribbon 飘带（默认）/ layer 双层纸 / tab 折角便签 */
  variant?: TitleVariant;
  children?: JSX.Element;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
  style?: JSX.CSSProperties;
}

/**
 * Title —— L0（tools/contracts/contracts/title.ts）。
 *
 * 尺寸与颜色都是修饰符：尺寸落在 root，颜色落在装饰层（三层颜色都靠它改变量）。
 */
export function Title(props: TitleProps): JSX.Element {
  const size = createMemo(() => props.size ?? 'middle');
  const variant = createMemo(() => props.variant ?? 'ribbon');
  const tint = createMemo(() => {
    const color = props.color ?? 'default';
    return color === 'default' ? undefined : `animal-title--color-${color}`;
  });
  const rootClass = createMemo(() =>
    ['animal-title', `animal-title--${size()}`, `animal-title--${variant()}`, props.class ?? '']
      .filter(Boolean)
      .join(' '),
  );

  return (
    <span class={rootClass()} style={props.style} data-part="root">
      <Show when={variant() === 'layer'}>
        <span data-part="layer" class={['animal-title__layer', tint()].filter(Boolean).join(' ')}>
          <span data-part="layerFront" class="animal-title__layer-front">
            {props.children}
          </span>
        </span>
      </Show>
      <Show when={variant() === 'tab'}>
        <span data-part="tab" class={['animal-title__tab', tint()].filter(Boolean).join(' ')}>
          <span data-part="tabText" class="animal-title__tab-text">
            {props.children}
          </span>
        </span>
      </Show>
      <Show when={variant() === 'ribbon'}>
        <span data-part="ribbon" class={['animal-title__ribbon', tint()].filter(Boolean).join(' ')}>
          <span
            data-part="ribbonBack"
            class="animal-title__ribbon-back animal-title__ribbon-back--left"
            aria-hidden="true"
          />
          <span
            data-part="ribbonBack"
            class="animal-title__ribbon-back animal-title__ribbon-back--right"
            aria-hidden="true"
          />
          <span
            data-part="ribbonFold"
            class="animal-title__ribbon-fold animal-title__ribbon-fold--left"
            aria-hidden="true"
          />
          <span
            data-part="ribbonFold"
            class="animal-title__ribbon-fold animal-title__ribbon-fold--right"
            aria-hidden="true"
          />
          <span data-part="ribbonFront" class="animal-title__ribbon-front" aria-hidden="true" />
          <span data-part="ribbonText" class="animal-title__ribbon-text">
            {props.children}
          </span>
        </span>
      </Show>
    </span>
  );
}

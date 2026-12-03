import { normalizeThumbSize } from '@animal-island/core';
import { createMemo, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

export type ScrollbarDirection = 'vertical' | 'horizontal' | 'both';

export interface ScrollbarProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'children' | 'style'> {
  height?: number | string;
  maxHeight?: number | string;
  width?: number | string;
  maxWidth?: number | string;
  direction?: ScrollbarDirection;
  thumbColor?: string;
  thumbSize?: number;
  showTrack?: boolean;
  children?: JSX.Element;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
  style?: JSX.CSSProperties;
}

const toCss = (value: number | string | undefined) =>
  typeof value === 'number' ? `${value}px` : value;

export function Scrollbar(props: ScrollbarProps): JSX.Element {
  const rest = omit(
    props,
    'height',
    'maxHeight',
    'width',
    'maxWidth',
    'direction',
    'thumbColor',
    'thumbSize',
    'showTrack',
    'class',
    'style',
  );

  const size = createMemo(() => normalizeThumbSize(props.thumbSize));
  const rootClass = createMemo(() =>
    [
      'animal-scrollbar',
      `animal-scrollbar--${props.direction ?? 'vertical'}`,
      props.class ?? '',
    ]
      .filter(Boolean)
      .join(' '),
  );

  const rootStyle = createMemo(() => ({
    ...props.style,
    height: toCss(props.height),
    'max-height': toCss(props.maxHeight),
    width: toCss(props.width),
    'max-width': toCss(props.maxWidth),
    '--animal-scrollbar-thumb': props.thumbColor,
    '--animal-scrollbar-size': `${size()}px`,
  }));

  return (
    <div
      {...rest}
      class={rootClass()}
      style={rootStyle()}
      data-part="root"
      data-show-track={props.showTrack ? '' : undefined}
      data-hidden={size() === 0 ? '' : undefined}
      tabindex="0"
    >
      {props.children}
    </div>
  );
}

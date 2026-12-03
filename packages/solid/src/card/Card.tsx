import { createMemo, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

export type CardType = 'default' | 'dashed';
export type CardColor =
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
export type CardPattern = 'none' | Exclude<CardColor, 'default'> | 'default';

export interface CardProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'children'> {
  type?: CardType;
  color?: CardColor;
  pattern?: CardPattern;
  hoverable?: boolean;
  children?: JSX.Element;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

export function Card(props: CardProps): JSX.Element {
  const rest = omit(props, 'type', 'color', 'pattern', 'hoverable', 'class');

  const rootClass = createMemo(() =>
    [
      'animal-card',
      `animal-card--${props.type ?? 'default'}`,
      props.color && props.color !== 'default' ? `animal-card--color-${props.color}` : '',
      props.pattern && props.pattern !== 'none' ? `animal-card--pattern-${props.pattern}` : '',
      props.class ?? '',
    ]
      .filter(Boolean)
      .join(' '),
  );

  return (
    <div
      {...rest}
      class={rootClass()}
      data-part="root"
      data-hoverable={props.hoverable ? '' : undefined}
    >
      {props.children}
    </div>
  );
}

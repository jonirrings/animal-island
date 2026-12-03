import { createMemo, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

export type BackgroundType =
  | 'default'
  | 'grid'
  | 'dots-dark-green'
  | 'sprinkles'
  | 'sweet-corner'
  | 'coffee-break'
  | 'dots-pink'
  | 'dots-purple'
  | 'dots-blue'
  | 'dots-yellow'
  | 'dots-orange'
  | 'dots-teal'
  | 'dots-green'
  | 'dots-red'
  | 'dots-lime-green'
  | 'dots-yellow-green'
  | 'dots-brown'
  | 'dots-warm-peach-pink'
  | 'dots-gray';

export interface BackgroundProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'children'> {
  type?: BackgroundType;
  children?: JSX.Element;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

const SCENE_TYPES = new Set<BackgroundType>(['sweet-corner', 'coffee-break']);

export function Background(props: BackgroundProps): JSX.Element {
  const rest = omit(props, 'type', 'class');

  const type = createMemo(() => props.type ?? 'default');
  const scene = createMemo(() => (SCENE_TYPES.has(type()) ? type() : undefined));
  const rootClass = createMemo(() =>
    ['animal-background', `animal-background--${type()}`, props.class ?? ''].filter(Boolean).join(' '),
  );

  return (
    <div {...rest} class={rootClass()} data-part="root" data-scene={scene()}>
      {props.children}
    </div>
  );
}

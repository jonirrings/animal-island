import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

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

export interface BackgroundProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** 背景图案类型，默认奶油色波点 */
  type?: BackgroundType;
  children?: Snippet;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
}

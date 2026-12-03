import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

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

export interface CardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  type?: CardType;
  color?: CardColor;
  pattern?: CardPattern;
  hoverable?: boolean;
  children?: Snippet;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
}

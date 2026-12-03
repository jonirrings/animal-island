import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

export type ScrollbarDirection = 'vertical' | 'horizontal' | 'both';

export interface ScrollbarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  height?: number | string;
  maxHeight?: number | string;
  width?: number | string;
  maxWidth?: number | string;
  direction?: ScrollbarDirection;
  thumbColor?: string;
  thumbSize?: number;
  showTrack?: boolean;
  children?: Snippet;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
}

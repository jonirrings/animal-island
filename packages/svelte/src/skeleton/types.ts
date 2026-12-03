import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

export type SkeletonVariant = 'text' | 'circle' | 'rect' | 'paragraph';
export type SkeletonPresetSize = 'small' | 'middle' | 'large';

export interface SkeletonProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  loading?: boolean;
  variant?: SkeletonVariant;
  active?: boolean;
  rows?: number;
  width?: number | string;
  rowWidths?: (number | string)[];
  widthValue?: number | string;
  heightValue?: number | string;
  children?: Snippet;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
}

export interface SkeletonButtonProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  size?: SkeletonPresetSize;
  active?: boolean;
  className?: string;
}

export interface SkeletonInputProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  size?: SkeletonPresetSize;
  active?: boolean;
  className?: string;
}

export interface SkeletonAvatarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  size?: SkeletonPresetSize;
  shape?: 'circle' | 'square';
  active?: boolean;
  className?: string;
}

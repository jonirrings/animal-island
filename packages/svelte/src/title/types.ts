import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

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

export interface TitleProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** 尺寸 */
  size?: TitleSize;
  /** 配色，与 Card 同名色板 */
  color?: TitleColor;
  /** 视觉变体：ribbon 飘带（默认）/ layer 双层纸 / tab 折角便签 */
  variant?: TitleVariant;
  children?: Snippet;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
}

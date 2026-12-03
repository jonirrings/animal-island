import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

export type BadgeSize = 'small' | 'medium';

export type BadgeColor =
  | 'app-red'
  | 'app-pink'
  | 'app-orange'
  | 'app-yellow'
  | 'app-teal'
  | 'app-green'
  | 'app-blue'
  | 'purple'
  | 'lime-green'
  | 'yellow-green'
  | 'brown'
  | 'warm-peach-pink';

export interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'title'> {
  /** 展示的内容：数字 / 字符串，或 snippet（富内容） */
  count?: Snippet | string | number;
  /** 展示封顶的数字值，超过时显示为 `${overflowCount}+` */
  overflowCount?: number;
  /** 数值为 0 时是否展示 */
  showZero?: boolean;
  /** 不展示数字，只展示一个小圆点 */
  dot?: boolean;
  /** 尺寸，仅对数字角标生效（dot 尺寸固定） */
  size?: BadgeSize;
  /** 颜色，与 Card / Tag 调色板一致 */
  color?: BadgeColor;
  /** 角标的原生 tooltip；缺省时用未封顶的真实数值 */
  title?: string;
  /** 徽标包裹的元素；不传即为独立使用 */
  children?: Snippet;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
}

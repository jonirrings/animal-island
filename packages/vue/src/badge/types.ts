import type { VNodeChild } from 'vue';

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

export interface BadgeProps {
  /** 展示的内容：数字 / 字符串 / 节点；富内容也可以走 #count 插槽 */
  count?: VNodeChild;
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
}

export interface BadgeSlots {
  /** 被包裹的元素；不传即为独立使用 */
  default?: () => unknown;
  /** 自定义角标内容，优先于 count */
  count?: () => unknown;
}

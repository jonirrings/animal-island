import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

export type DividerType =
  | 'dashed-brown'
  | 'thin'
  | 'hairline'
  | 'wave-yellow'
  | 'squiggle'
  | 'ocean-wave';

export interface DividerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** 分隔线类型（type 与 icon 二选一，icon 优先） */
  type?: DividerType;
  /** 是否播放海浪动画，仅 type="ocean-wave" 生效，默认 true */
  animated?: boolean;
  /** 图标 snippet；传入时渲染「图标 + 连接线」铺满整行 */
  icon?: Snippet;
  /** 图标占位宽度（px），用于计算循环节奏 */
  iconSize?: number;
  /** 相邻图标之间的连接线长度（px） */
  iconGap?: number;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
}

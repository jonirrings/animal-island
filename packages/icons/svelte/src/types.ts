import type { SVGAttributes } from 'svelte/elements';
import type { Component, Snippet } from 'svelte';

/** 图标的紧凑节点表示：`[标签, 属性]`，有子元素时是 `[标签, 属性, 子节点列表]`。 */
export type IconNode =
  | [name: string, attributes: Record<string, string>]
  | [name: string, attributes: Record<string, string>, children: IconNode[]];

export interface IconData {
  name: string;
  viewBox: string;
  /** 根 `<svg>` 上的表现属性（fill / stroke / stroke-width / ...）。 */
  root: Record<string, string>;
  node: IconNode[];
}

export type IconProps = Omit<
  SVGAttributes<SVGSVGElement>,
  'color' | 'fill' | 'stroke-width' | 'strokeWidth' | 'title'
> & {
  /** 渲染尺寸（宽高一致），默认 24。`null` 等同不传。 */
  size?: number | string | null;
  /** 描边颜色，默认墨色 #2A2A2A。传 `currentColor` 可跟随父级文字颜色。 */
  color?: string;
  /** 填充色，默认 none。只对没有自带 fill 的图元生效。 */
  fill?: string;
  /** 描边宽度，相对基准 3.5 缩放；传 7 会让根与内层一起加倍。 */
  strokeWidth?: number | string | null;
  /** 无障碍标题，渲染为 SVG title 节点。 */
  title?: string;
  class?: string;
  children?: Snippet;
};

export type Icon = Component<IconProps>;

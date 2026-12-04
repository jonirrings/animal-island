/**
 * 下拉浮层的几何判断。
 *
 * Select 的下拉需要决定两件事：向上还是向下展开，以及 game 变体往左还是往右
 * 侧弹。判断本身是纯算术，唯一的输入是几组数字 —— 因此放进 core，
 * 让四框架读到同一个结果，而不是各自写一遍 `spaceBelow < height && spaceAbove > spaceBelow`。
 *
 * 这里只输出方向，不产出样式：位置由 CSS 的 `[data-side]` / `[data-align]` 规则决定。
 */

export interface DropdownRect {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface DropdownViewport {
  width: number;
  height: number;
}

export type DropdownSide = 'below' | 'above';

/** default：贴触发区左对齐展开；game：贴在触发区左/右侧。 */
export type DropdownAlign = 'right' | 'left';

export interface DropdownGeometryInput {
  trigger: DropdownRect;
  viewport: DropdownViewport;
  /** 下拉的估计高度；未知时传 0，结果会偏向「空间更大的一侧」。 */
  dropdownHeight: number;
  variant?: 'default' | 'game';
  /** game 侧边面板的估计宽度，默认 200。 */
  panelWidth?: number;
}

export interface DropdownGeometry {
  side: DropdownSide;
  align: DropdownAlign;
}

/** 下拉与触发区之间的间距由 CSS 的 margin 负责，这里不参与计算。 */
export function computeDropdownGeometry(input: DropdownGeometryInput): DropdownGeometry {
  const { trigger, viewport, dropdownHeight } = input;

  const spaceBelow = viewport.height - trigger.bottom;
  const spaceAbove = trigger.top;

  // 放得下就向下；放不下时选空间更大的一侧。相等时向下，与原生 select 一致。
  const side: DropdownSide =
    spaceBelow >= dropdownHeight || spaceBelow >= spaceAbove ? 'below' : 'above';

  let align: DropdownAlign = 'right';
  if (input.variant === 'game') {
    const panelWidth = input.panelWidth ?? 200;
    align = trigger.right + panelWidth > viewport.width ? 'left' : 'right';
  }

  return { side, align };
}

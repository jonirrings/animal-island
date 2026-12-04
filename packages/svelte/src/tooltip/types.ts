import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

export type TooltipPlacement =
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'
  | 'left'
  | 'left-start'
  | 'left-end'
  | 'right'
  | 'right-start'
  | 'right-end';

export type TooltipTrigger = 'hover' | 'focus' | 'click';

export type TooltipVariant = 'default' | 'island';

export interface TooltipProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  /** 提示内容：纯文本或一段 snippet */
  title?: Snippet | string;
  /** 位置 */
  placement?: TooltipPlacement;
  /** 触发方式 */
  trigger?: TooltipTrigger;
  /** 视觉风格 */
  variant?: TooltipVariant;
  /** 是否显示边框 */
  bordered?: boolean;
  /** 触发元素 */
  children?: Snippet;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
  /** Svelte 惯用的 class 属性，与 className 同样排在内置类名之后 */
  class?: string;
}

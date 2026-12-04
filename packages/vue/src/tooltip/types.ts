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

export interface TooltipProps {
  /**
   * 提示内容。
   *
   * 纯文本走这个 prop；富内容用 `#title` 插槽（对应契约里的 node）。
   */
  title?: string;
  /** 位置 */
  placement?: TooltipPlacement;
  /** 触发方式 */
  trigger?: TooltipTrigger;
  /** 视觉风格 */
  variant?: TooltipVariant;
  /** 是否显示边框 */
  bordered?: boolean;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
}

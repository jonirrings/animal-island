import type { DeepPartial, Messages } from '@animal-island/messages';
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

export type DrawerPlacement = 'left' | 'right' | 'top' | 'bottom';

export interface DrawerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  /** 是否可见 */
  open: boolean;
  /** 标题；提供时作为 aria-labelledby 的目标，并显示关闭按钮 */
  title?: Snippet | string;
  /** 滑入方向 */
  placement?: DrawerPlacement;
  /** 面板宽度（left / right 生效） */
  width?: number | string;
  /** 面板高度（top / bottom 生效） */
  height?: number | string;
  /** 点击遮罩关闭 */
  maskClosable?: boolean;
  /** 打开时把页面主体缩小，制造景深 */
  pushBackground?: boolean;
  /** 底部区域；不传或 null 都不渲染 */
  footer?: Snippet | string | null;
  /** 请求关闭（遮罩 / Esc / 关闭按钮） */
  onClose?: () => void;
  /** 遮罩层内联样式 */
  maskStyle?: string;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['drawer']>;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
  /** Svelte 惯用的 class 属性，与 className 同样排在内置类名之后 */
  class?: string;
  /** 抽屉内容 */
  children?: Snippet;
}

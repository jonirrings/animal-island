import type { DeepPartial, Messages } from '@animal-island/messages';
import type { VNode } from 'vue';

export type DrawerPlacement = 'left' | 'right' | 'top' | 'bottom';

export interface DrawerProps {
  /** 是否可见（v-model:open） */
  open: boolean;
  /** 标题；提供时作为 aria-labelledby 的目标，并显示关闭按钮 */
  title?: string | VNode;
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
  footer?: string | VNode | null;
  /** 遮罩层内联样式 */
  maskStyle?: Record<string, string>;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['drawer']>;
  /** 使用方类名，追加在面板类名之后 */
  className?: string;
}

export interface DrawerEmits {
  /** v-model:open */
  (e: 'update:open', open: boolean): void;
  /** 请求关闭（遮罩 / Esc / 关闭按钮） */
  (e: 'close'): void;
}

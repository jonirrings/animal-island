import type { DeepPartial, Messages } from '@animal-island/messages';
import type { Snippet } from 'svelte';

export type ModalVariant = 'default' | 'game';

export interface ModalProps {
  /** 是否可见 */
  open: boolean;
  /** 默认 game；游戏化外形用 clip-path 绘制 */
  variant?: ModalVariant;
  title?: Snippet | string;
  width?: number | string;
  /** 点击遮罩关闭 */
  maskClosable?: boolean;
  /**
   * 底部区域三态（§4.4）：
   * 不传 = 渲染默认取消/确定；`null` = 不渲染；node = 自定义
   */
  footer?: Snippet | string | null;
  onClose?: () => void;
  onOk?: () => void;
  /** 打字机每字间隔 (ms) */
  typeSpeed?: number;
  typewriter?: boolean;
  maskStyle?: string;
  /** 覆盖内置文案（优先级高于 LocaleProvider） */
  messages?: DeepPartial<Messages['modal']>;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
  class?: string;
  style?: string;
  onClick?: (event: MouseEvent) => void;
  children?: Snippet | string;
}

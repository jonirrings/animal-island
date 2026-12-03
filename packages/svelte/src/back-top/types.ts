import type { ScrollTarget } from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import type { HTMLButtonAttributes } from 'svelte/elements';

export interface BackTopProps extends Omit<HTMLButtonAttributes, 'onclick' | 'type'> {
  /** 滚动容器，缺省为 window */
  target?: () => ScrollTarget;
  /** 滚动超过多少像素后显示，默认 400 */
  visibilityHeight?: number;
  /** 滚动回顶部的动画时长（ms），<= 0 表示直接跳转 */
  duration?: number;
  /** 点击后的回调 */
  onClick?: (event: MouseEvent) => void;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['back-top']>;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
  /** Svelte 惯用的 class 属性，与 className 同样排在内置类名之后 */
  class?: string;
}

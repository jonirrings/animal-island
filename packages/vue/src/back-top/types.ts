import type { ScrollTarget } from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';

export interface BackTopProps {
  /** 滚动容器，缺省为 window */
  target?: () => ScrollTarget;
  /** 滚动超过多少像素后显示，默认 400 */
  visibilityHeight?: number;
  /** 滚动回顶部的动画时长（ms），<= 0 表示直接跳转 */
  duration?: number;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['back-top']>;
}

export interface BackTopEmits {
  /** 点击后的回调 */
  (e: 'click', event: MouseEvent): void;
}

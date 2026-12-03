export type ScrollbarDirection = 'vertical' | 'horizontal' | 'both';

export interface ScrollbarProps {
  /** 容器高度，数字按 px 处理 */
  height?: number | string;
  /** 容器最大高度 */
  maxHeight?: number | string;
  /** 容器宽度 */
  width?: number | string;
  /** 容器最大宽度 */
  maxWidth?: number | string;
  /** 滚动方向，默认 vertical */
  direction?: ScrollbarDirection;
  /** 滑块颜色，默认取次级文字色 */
  thumbColor?: string;
  /** 滑块粗细（px），默认 8；0 隐藏滚动条 */
  thumbSize?: number;
  /** 是否显示轨道底色 */
  showTrack?: boolean;
}

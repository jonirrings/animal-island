export type SkeletonVariant = 'text' | 'circle' | 'rect' | 'paragraph';
export type SkeletonPresetSize = 'small' | 'middle' | 'large';

export interface SkeletonProps {
  /** 是否显示骨架屏（false 时直接渲染插槽） */
  loading?: boolean;
  /** 骨架屏变体 */
  variant?: SkeletonVariant;
  /** 是否启用流光动画 */
  active?: boolean;
  /** 行数（paragraph 模式有效） */
  rows?: number;
  /** 宽度（text 模式有效） */
  width?: number | string;
  /** 每行宽度（paragraph 模式有效） */
  rowWidths?: (number | string)[];
  /** 宽高（circle / rect 模式有效） */
  widthValue?: number | string;
  heightValue?: number | string;
}

export interface SkeletonButtonProps {
  size?: SkeletonPresetSize;
  active?: boolean;
}

export interface SkeletonInputProps {
  size?: SkeletonPresetSize;
  active?: boolean;
}

export interface SkeletonAvatarProps {
  size?: SkeletonPresetSize;
  shape?: 'circle' | 'square';
  active?: boolean;
}

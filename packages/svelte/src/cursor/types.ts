import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

export type CursorType = 'default' | 'raindrop';

export interface CursorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  children?: Snippet | string;
  /**
   * 光标风格，默认 `default`。
   * - `default`：粗描边圆角箭头
   * - `raindrop`：蓝色雨滴
   */
  type?: CursorType;
  /**
   * 是否对所有后代强制覆盖光标，默认 `true`。
   * `false` 时只作用于容器自身，交互元素保留 pointer / text / not-allowed。
   */
  forceAll?: boolean;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
}

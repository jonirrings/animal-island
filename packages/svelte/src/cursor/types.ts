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
   *
   * `false` 时**只有容器自身**是自定义光标：普通后代一律 `cursor: auto`，
   * 交互元素保留 pointer / text / not-allowed。也就是说容器必须自己承担悬停面 ——
   * 若在容器里再垫一个铺满的子元素，鼠标落在它身上就读不到自定义光标了。
   */
  forceAll?: boolean;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
}

import type { HTMLAttributes } from 'svelte/elements';

export type RateSize = 'small' | 'middle' | 'large';

export interface RateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** 当前评分（受控） */
  value?: number;
  /** 默认评分（非受控） */
  defaultValue?: number;
  /** 星星总数 */
  count?: number;
  /** 尺寸 */
  size?: RateSize;
  /** 只读，仅展示不可交互 */
  readonly?: boolean;
  /** 再次点击同一颗星时清空评分，默认开启 */
  allowClear?: boolean;
  /** 评分变化回调，清空时为 0 */
  onChange?: (value: number) => void;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
  /** Svelte 惯用的 class 属性，与 className 同样排在内置类名之后 */
  class?: string;
}

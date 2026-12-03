import type { HTMLAttributes } from 'svelte/elements';

export interface FooterProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** 版权文案，默认 `All Rights Reserved.` */
  text?: string;
  /** 年份，默认取当前年份 */
  year?: number;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
}

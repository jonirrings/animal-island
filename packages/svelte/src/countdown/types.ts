import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { CountdownShakeOptions } from '@animal-island/core';

export type CountdownSize = 'small' | 'middle' | 'large';
export type CountdownVariant = 'default' | 'island';

export interface CountdownReminderRule {
  /** 剩余秒数小于等于此值时生效；多条命中时取阈值最小的 */
  seconds: number;
  /** 提醒色，支持任意 CSS 颜色或变量 */
  color: string;
}

export type { CountdownShakeOptions };

export interface CountdownProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'prefix' | 'children'> {
  /** 结束时刻，时间戳或 Date */
  value: number | Date;
  /** 输出模板，支持 DD / HH / mm / ss 与任意字面量，默认 `HH:mm:ss` */
  format?: string;
  /** 倒计时前的说明内容 */
  prefix?: Snippet | string;
  /** 尺寸 */
  size?: CountdownSize;
  /** 外观 */
  variant?: CountdownVariant;
  /** 数字块是否带边框 */
  bordered?: boolean;
  /** 提醒配色：true 用内置规则，数组完全替换 */
  reminder?: boolean | readonly CountdownReminderRule[];
  /** 抖动提醒：true / 秒数 / 自定义参数 */
  shake?: boolean | number | CountdownShakeOptions;
  /** 剩余毫秒变化时触发 */
  onChange?: (remaining: number) => void;
  /** 归零时触发一次 */
  onFinish?: () => void;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
  /** Svelte 惯用的 class 属性，与 className 同样排在内置类名之后 */
  class?: string;
}

import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { CountUpEasing, CountUpEasingFunction } from '@animal-island/core';

export type CountUpSize = 'small' | 'middle' | 'large';
export type CountUpVariant = 'default' | 'island';

export type { CountUpEasing, CountUpEasingFunction };

/** onComplete 的返回值：带 `shouldRepeat` 可在 delay 秒后自动重播。 */
export interface CountUpCompleteResult {
  /** 是否重播动画 */
  shouldRepeat?: boolean;
  /** 重播前的等待时间（秒），默认 0 */
  delay?: number;
  /** 重播时的起始值，默认回到 start */
  newStartAt?: number;
}

export interface CountUpCelebrateOptions {
  /** 贴纸文案；不传则不渲染贴纸 */
  text?: Snippet | string;
}

export interface CountUpRenderState {
  /** 当前展示值 */
  value: number;
  /** 重置到起始值并重新播放 */
  reset: (newStartAt?: number) => void;
}

export interface CountUpProps extends Omit<HTMLAttributes<HTMLDivElement>, 'prefix' | 'children'> {
  /** 起始值，默认 0 */
  start?: number;
  /** 目标值 */
  end: number;
  /** 动画时长（秒），0 表示直接到位 */
  duration?: number;
  /** 是否开始计数；改回 false 会暂停并保留当前值 */
  isCounting?: boolean;
  /** 小数位数，缺省取 start / end 中较大的那个 */
  decimalPlaces?: number;
  /** 小数点符号，默认 `.` */
  decimalSeparator?: string;
  /** 千分位符号，默认不分组 */
  thousandsSeparator?: string;
  /** 缓动曲线，默认 `easeOutCubic` */
  easing?: CountUpEasing;
  /** 完全接管数字格式化，优先级高于三个格式化成因 */
  formatter?: (value: number) => string | number;
  /** 展示值刷新间隔（秒），0 表示每帧刷新 */
  updateInterval?: number;
  /** 数字前缀 */
  prefix?: Snippet | string;
  /** 数字后缀 */
  suffix?: Snippet | string;
  /** 尺寸 */
  size?: CountUpSize;
  /** 外观 */
  variant?: CountUpVariant;
  /** 数字块是否带边框 */
  bordered?: boolean;
  /** 结束后的庆祝动效 */
  celebrate?: boolean | CountUpCelebrateOptions;
  /** 展示值每次变化时触发 */
  onUpdate?: (value: number) => void;
  /** 计数结束时触发，可返回重播配置 */
  onComplete?: (elapsedTime: number) => void | CountUpCompleteResult;
  /** 渲染函数，收到 { value, reset }，可完全接管数字渲染 */
  children?: Snippet<[CountUpRenderState]>;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
  /** Svelte 惯用的 class 属性，与 className 同样排在内置类名之后 */
  class?: string;
}

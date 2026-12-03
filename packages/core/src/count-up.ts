/**
 * 数字滚动的缓动与格式化。
 *
 * 与 Countdown 同理：四框架要用同一套缓动曲线、同一套千分位/小数位规则，
 * 否则同一个 `end` 在四个框架里会显示出不同的字符串（PORTING-PLAN §6.2）。
 */

/** 内置缓动曲线名。 */
export type CountUpEasingName =
  | 'linear'
  | 'easeInCubic'
  | 'easeOutCubic'
  | 'easeInOutCubic'
  | 'easeOutExpo';

/** 自定义缓动：入参是 0→1 的线性进度，返回 0→1 的缓动进度。 */
export type CountUpEasingFunction = (progress: number) => number;

export type CountUpEasing = CountUpEasingName | CountUpEasingFunction;

const EASINGS: Record<CountUpEasingName, CountUpEasingFunction> = {
  linear: (progress) => progress,
  easeInCubic: (progress) => progress * progress * progress,
  easeOutCubic: (progress) => 1 - (1 - progress) ** 3,
  easeInOutCubic: (progress) =>
    progress < 0.5 ? 4 * progress * progress * progress : 1 - (-2 * progress + 2) ** 3 / 2,
  easeOutExpo: (progress) => (progress >= 1 ? 1 : 1 - 2 ** (-10 * progress)),
};

/**
 * 解析缓动。
 *
 * 未知的曲线名回退到 `easeOutCubic`，而不是抛错：`easing` 常由配置或 URL 参数传入，
 * 传错一个名字不该让整块动画崩掉。
 */
export function resolveCountUpEasing(easing: CountUpEasing): CountUpEasingFunction {
  if (typeof easing === 'function') return easing;
  return EASINGS[easing as CountUpEasingName] ?? EASINGS.easeOutCubic;
}

/** 数值的小数位数，用于推导默认的 `decimalPlaces`。 */
export function decimalCount(value: number): number {
  const text = String(value);
  const dot = text.indexOf('.');
  return dot === -1 ? 0 : text.length - dot - 1;
}

/** 按千分位分组；分隔符为空串时原样返回。 */
export function groupThousands(text: string, separator: string): string {
  return separator === '' ? text : text.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

export interface CountUpFormatOptions {
  /** 小数位数，0 表示取整 */
  decimalPlaces: number;
  /** 小数点符号，默认 `.` */
  decimalSeparator?: string;
  /** 千分位符号，默认不分组 */
  thousandsSeparator?: string;
}

/**
 * 默认的数字格式化：先四舍五入到指定位数，再补小数点与千分位符号。
 *
 * 负数单独处理符号位：`(-1234.5).toFixed(1)` 得到 `-1234.5`，直接切分会把
 * `-` 当成整数的一部分参与分组（`-1,234.5` 尚可，但 `-1234` 会被分成 `-1,234`
 * 之外的情形取决于正则边界），这里显式剥掉符号更可靠。
 */
export function formatCount(value: number, options: CountUpFormatOptions): string {
  const { decimalPlaces, decimalSeparator = '.', thousandsSeparator = '' } = options;
  if (!Number.isFinite(value)) return String(value);

  const negative = value < 0;
  const absolute = Math.abs(value);
  const fixed = absolute.toFixed(Math.max(0, decimalPlaces));
  const [integer, fraction] = fixed.split('.');
  const body =
    fraction === undefined
      ? groupThousands(integer, thousandsSeparator)
      : `${groupThousands(integer, thousandsSeparator)}${decimalSeparator}${fraction}`;

  return negative ? `-${body}` : body;
}

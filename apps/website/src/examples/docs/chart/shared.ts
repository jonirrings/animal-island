/**
 * 色板、内联样式与示例工厂 —— 与参考站 demo 的 `gallery-shared.ts` 逐值一致。
 *
 * 色板沿用参考站的四组：薄荷草甸、落日暖色、林间深浅、花田色。示例的
 * `colors` 与 `style` 直接引用它们，两边同一个示例应当是同一组颜色。
 */

import type { ChartExampleProps, ChartGalleryExample, ChartPoint, ChartStyle } from './types';

/** 薄荷、草绿、暖黄、蜜桃、花紫 */
export const meadow = ['#48a891', '#97bc76', '#e4b75c', '#ce9271', '#aa91ba'];
/** 蜜桃、暖黄、粉紫、淡紫、灰绿 */
export const sunset = ['#dc886b', '#e4b75c', '#c993a5', '#ab8cba', '#8dab9b'];
/** 深薄荷到浅草绿 */
export const forest = ['#408f7c', '#68a18b', '#8fb6a0', '#b3cbb4', '#d2dfc8'];
/** 花紫、粉、杏、草绿、橄榄 */
export const flowers = ['#a88abb', '#d38ba3', '#e9b782', '#92b7a0', '#c1b979'];

/** 奶油底 */
export const creamSurface: ChartStyle = { background: '#fffaf0', borderColor: '#eadfc9' };
/** 薄荷底 */
export const mintSurface: ChartStyle = { background: '#f3f8ef', borderColor: '#dce6d6' };
/** 花田底 */
export const blossomSurface: ChartStyle = { background: '#fcf5f1', borderColor: '#eadcd4' };

/**
 * 建一组示例：默认高度 240，`props` 里显式给的 height 优先。
 *
 * 与参考站同名同签名，参数顺序也一致，方便逐行对照两边数据。
 */
export function galleryExample(
  id: string,
  title: string,
  description: string,
  props: Omit<ChartExampleProps, 'title' | 'description'>,
): ChartGalleryExample {
  return { id, props: { height: 240, ...props, title, description } };
}

/** 把名称、数值与可选单点颜色组成数据点。 */
export function namedPoints(
  names: readonly string[],
  values: readonly number[],
  colors?: readonly string[],
): ChartPoint[] {
  return names.map((name, index) => ({
    name,
    value: values[index],
    color: colors?.[index % colors.length],
  }));
}

/**
 * 格式化函数的源码文本。
 *
 * 示例的「查看配置」要把函数原样写成可复制的代码，而 `Function.prototype
 * .toString()` 在服务端与客户端会得到两份不同的文本：构建产物里的函数名会变，
 * 压缩器还会重写箭头参数。两者写进 DOM 就是文本不一致，React 与 Vue 都会报
 * hydration mismatch（本站的示例是 SSR 的，参考站是纯 SPA 才没碰到）。
 *
 * 所以源码在这里手写一份，按函数引用查表；查不到才回退到 `toString()`。
 */
const FORMATTER_SOURCES = new Map<unknown, string>();

/** 百分比单位；刻度、提示与中心读数共用。 */
export const formatPercent = (value: number): string => `${Math.round(value)}%`;
/** 摄氏度单位；负温度同样格式。 */
export const formatTemperature = (value: number): string => `${Math.round(value)}°C`;
/** 分钟单位。 */
export const formatMinutes = (value: number): string => `${Math.round(value)} 分`;

FORMATTER_SOURCES.set(formatPercent, '(value) => `${Math.round(value)}%`');
FORMATTER_SOURCES.set(formatTemperature, '(value) => `${Math.round(value)}°C`');
FORMATTER_SOURCES.set(formatMinutes, '(value) => `${Math.round(value)} 分`');

/**
 * 取格式化函数的可复制源码。
 *
 * 优先查手写表（SSR 与客户端一致），查不到才回退 `toString()`——那意味着新增的
 * 格式化函数没有登记，会重新引入 hydration 不匹配，所以这里同时把它当错误报出来。
 */
export function formatterSource(fn: (value: number) => string): string {
  const known = FORMATTER_SOURCES.get(fn);
  if (known) return known;
  console.warn('[chart] 格式化函数未登记源码，代码块可能在 SSR 下文本不一致');
  return fn.toString();
}

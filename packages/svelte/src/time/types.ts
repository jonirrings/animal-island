import type { TimeLocale } from '@animal-island/core';
import type { HTMLAttributes } from 'svelte/elements';

/** 展示变体：default 时钟卡片（时间 + 日期胶囊）/ game 竖排 HUD。 */
export type TimeVariant = 'default' | 'game';

export interface TimeProps extends HTMLAttributes<HTMLDivElement> {
  /** 展示变体，默认 default */
  variant?: TimeVariant;
  /** 星期格式，支持 dayjs 核心 token（dddd / ddd / dd / d） */
  weekdayFormat?: string;
  /** 月日格式，支持 dayjs 核心 token；缺省按 locale 决定 */
  dateFormat?: string;
  /** 日期行语言，默认 en */
  locale?: TimeLocale;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
  /** Svelte 惯用的 class 属性，与 className 同样排在内置类名之后 */
  class?: string;
}

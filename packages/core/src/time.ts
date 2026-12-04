/**
 * Time 组件的日期格式化。
 *
 * 上游用 dayjs 解析 `weekdayFormat` / `dateFormat` 里的 token。本仓不引入 dayjs
 * （PORTING-PLAN §6.2：跨框架必须逐字一致的纯函数放 core），因此这里实现一个
 * 只覆盖 Time 实际会用到的 token 子集，并且在两种语言下都给出确定的输出。
 *
 * 语言名不走 `Intl`：ICU 数据会随 Node / 浏览器版本变化，而四个框架必须渲染
 * 出同一串文字。月份与星期的名字直接写成常量表。
 */

export type TimeLocale = 'en' | 'zh-cn';

const EN_MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const EN_MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const ZH_MONTHS_LONG = [
  '一月',
  '二月',
  '三月',
  '四月',
  '五月',
  '六月',
  '七月',
  '八月',
  '九月',
  '十月',
  '十一月',
  '十二月',
];

const EN_WEEKDAYS_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const EN_WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const EN_WEEKDAYS_MIN = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const ZH_WEEKDAYS_LONG = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
const ZH_WEEKDAYS_SHORT = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const ZH_WEEKDAYS_MIN = ['日', '一', '二', '三', '四', '五', '六'];

const pad = (value: number): string => String(value).padStart(2, '0');

/** 12 小时制的小时；0 点显示 12。 */
const to12Hour = (hour: number): number => (hour % 12 === 0 ? 12 : hour % 12);

interface TokenContext {
  date: Date;
  locale: TimeLocale;
}

const TOKENS: Record<string, (context: TokenContext) => string> = {
  YYYY: ({ date }) => String(date.getFullYear()),
  YY: ({ date }) => pad(date.getFullYear() % 100),
  MMMM: ({ date, locale }) =>
    locale === 'zh-cn' ? ZH_MONTHS_LONG[date.getMonth()] : EN_MONTHS_LONG[date.getMonth()],
  MMM: ({ date, locale }) =>
    locale === 'zh-cn' ? `${date.getMonth() + 1}月` : EN_MONTHS_SHORT[date.getMonth()],
  MM: ({ date }) => pad(date.getMonth() + 1),
  M: ({ date }) => String(date.getMonth() + 1),
  DD: ({ date }) => pad(date.getDate()),
  D: ({ date }) => String(date.getDate()),
  dddd: ({ date, locale }) =>
    locale === 'zh-cn' ? ZH_WEEKDAYS_LONG[date.getDay()] : EN_WEEKDAYS_LONG[date.getDay()],
  ddd: ({ date, locale }) =>
    locale === 'zh-cn' ? ZH_WEEKDAYS_SHORT[date.getDay()] : EN_WEEKDAYS_SHORT[date.getDay()],
  dd: ({ date, locale }) =>
    locale === 'zh-cn' ? ZH_WEEKDAYS_MIN[date.getDay()] : EN_WEEKDAYS_MIN[date.getDay()],
  d: ({ date }) => String(date.getDay()),
  HH: ({ date }) => pad(date.getHours()),
  H: ({ date }) => String(date.getHours()),
  hh: ({ date }) => pad(to12Hour(date.getHours())),
  h: ({ date }) => String(to12Hour(date.getHours())),
  mm: ({ date }) => pad(date.getMinutes()),
  m: ({ date }) => String(date.getMinutes()),
  ss: ({ date }) => pad(date.getSeconds()),
  s: ({ date }) => String(date.getSeconds()),
  A: ({ date }) => (date.getHours() < 12 ? 'AM' : 'PM'),
  a: ({ date }) => (date.getHours() < 12 ? 'am' : 'pm'),
};

/**
 * 按 dayjs 风格 token 格式化。
 *
 * 支持 `[literal]` 转义（dayjs 的约定），其余未识别的字符原样输出。
 * 长 token 必须排在短 token 前面，否则 `YYYY` 会先被 `YY` 吃掉。
 */
const TOKEN_PATTERN =
  /\[([^\]]*)\]|YYYY|YY|MMMM|MMM|MM|M|DD|D|dddd|ddd|dd|d|HH|H|hh|h|mm|m|ss|s|A|a/g;

export function formatTime(date: Date, format: string, locale: TimeLocale): string {
  return format.replace(TOKEN_PATTERN, (match, literal: string | undefined) => {
    if (literal !== undefined) return literal;
    const render = TOKENS[match];
    return render ? render({ date, locale }) : match;
  });
}

/** 日期格式的语言默认值：中文「6月8日」，英文「Jun 8」。 */
export function defaultTimeDateFormat(locale: TimeLocale): string {
  return locale === 'zh-cn' ? 'M月D日' : 'MMM D';
}

export interface TimeParts {
  /** 两位小时，未挂载时为 `--` */
  hour: string;
  /** 两位分钟，未挂载时为 `--` */
  minute: string;
  /** 星期文本，未挂载时为空串 */
  weekday: string;
  /** 月日文本，未挂载时为空串 */
  monthDay: string;
}

export interface TimeFormatOptions {
  locale?: TimeLocale;
  weekdayFormat?: string;
  dateFormat?: string;
}

/** 未挂载时的占位：与真实值等宽，切换时不引起布局跳动。 */
export const TIME_PLACEHOLDER: TimeParts = {
  hour: '--',
  minute: '--',
  weekday: '',
  monthDay: '',
};

/**
 * 把某一时刻切成四段文本。
 *
 * `date` 传 `null` 表示「尚未挂载」：服务端与客户端首帧都走占位分支，
 * 避免两端各读一次 `new Date()` 造成的 hydration 不一致。
 */
export function resolveTimeParts(
  date: Date | null,
  { locale = 'en', weekdayFormat = 'dddd', dateFormat }: TimeFormatOptions = {},
): TimeParts {
  if (!date) return TIME_PLACEHOLDER;
  return {
    hour: pad(date.getHours()),
    minute: pad(date.getMinutes()),
    weekday: formatTime(date, weekdayFormat, locale),
    monthDay: formatTime(date, dateFormat ?? defaultTimeDateFormat(locale), locale),
  };
}

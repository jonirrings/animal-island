/**
 * 日期数学与事项布局。
 *
 * DatePicker 与 Calendar 共用同一套日期运算：解析、序列化、月网格、加减、范围归一。
 * 四框架必须切出同一张网格、排出同一串事项，因此这些全是纯函数，放在 core。
 *
 * 不引入 dayjs（PORTING-PLAN §6.2）：用到的只是「年月日 + 加天数 + 网格起点」，
 * 但自己写要注意两件事，下面的实现分别处理：
 *
 * 1. **夏令时**。同一天在 DST 切换日可能只有 23 或 25 小时，用 `+86400000` 加一天
 *    会漂移到前一天或后一天。这里把所有算术换成 UTC 天序号（`dayNumber`），
 *    加减只在天序号的整数上加，再换回本地日期。
 * 2. **严格解析**。`new Date('2026-02-30')` 会静默进位成 3 月 2 日。日期值必须
 *    拒绝越界，否则「用户输入了一个不存在的日子」会变成一个别处的合法日期。
 *
 * 周起点是周日，与两版母版一致（表头「日 一 二 …」）。
 */

import { formatTime, type TimeLocale } from './time.js';

const DAY_MS = 86_400_000;

/** 一个月网格固定 6 行 × 7 列：任何月份都能完整铺满，切换时不跳行数。 */
export const CALENDAR_COLS = 7;
export const CALENDAR_ROWS = 6;
export const CALENDAR_CELLS = CALENDAR_COLS * CALENDAR_ROWS;

/** 每个单元格最多平铺几条事项，超出的折叠为 +N。与样式里的行数对齐。 */
export const CALENDAR_MAX_EVENT_ROWS = 2;

/** 本地日期 → UTC 天序号。同一日历日的序号恒定，不受时区与 DST 影响。 */
export function dayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
}

/** UTC 天序号 → 本地日期（当天 0 点）。 */
export function fromDayNumber(serial: number): Date {
  const utc = new Date(serial * DAY_MS);
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
}

/** 构造本地日期，时间归零。 */
export function createDate(year: number, month: number, day: number): Date {
  return new Date(year, month, day);
}

export function addDays(date: Date, days: number): Date {
  return fromDayNumber(dayNumber(date) + days);
}

/** 加月份；目标月没有该日时收敛到月末（1 月 31 日 + 1 月 = 2 月 28/29 日）。 */
export function addMonths(date: Date, months: number): Date {
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return new Date(target.getFullYear(), target.getMonth(), Math.min(date.getDate(), lastDay));
}

export function addYears(date: Date, years: number): Date {
  return addMonths(date, years * 12);
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function sameDay(a: Date, b: Date): boolean {
  return dayNumber(a) === dayNumber(b);
}

export function sameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

/** `a` 是否早于 `b`（按日历日比较）。 */
export function isBeforeDay(a: Date, b: Date): boolean {
  return dayNumber(a) < dayNumber(b);
}

export function isAfterDay(a: Date, b: Date): boolean {
  return dayNumber(a) > dayNumber(b);
}

export function isBetweenDay(date: Date, start: Date, end: Date): boolean {
  const serial = dayNumber(date);
  return serial > dayNumber(start) && serial < dayNumber(end);
}

const pad = (value: number): string => String(value).padStart(2, '0');

/** 序列化为 `YYYY-MM-DD`。 */
export function toDayValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** 序列化为 `YYYY-MM`。 */
export function toMonthValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

const DAY_PATTERN = /^(\d{4})-(\d{1,2})-(\d{1,2})$/;
const MONTH_PATTERN = /^(\d{4})-(\d{1,2})$/;

/**
 * 严格解析日期字符串。
 *
 * 接受 `YYYY-MM-DD` / `YYYY-M-D`（以及 `monthOnly` 下的 `YYYY-MM` / `YYYY-M`）。
 * 拒绝 2026-02-30、2026-13-01 这类越界值 —— 不是把 `Date` 的进位交给运气。
 */
export function parseDateValue(
  input: string | null | undefined,
  options: { monthOnly?: boolean } = {},
): Date | null {
  if (!input) return null;
  const text = input.trim();

  const match = (options.monthOnly ? MONTH_PATTERN : DAY_PATTERN).exec(text);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = options.monthOnly ? 1 : Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1) return null;

  // 用 UTC 构造后核对字段：本地时间在 DST 的「跳过的一小时」里可能把 0 点归到前一天。
  const candidate = new Date(Date.UTC(year, month - 1, day));
  if (
    candidate.getUTCFullYear() !== year ||
    candidate.getUTCMonth() !== month - 1 ||
    candidate.getUTCDate() !== day
  ) {
    return null;
  }
  return createDate(year, month - 1, day);
}

/**
 * 解析「月份」输入：`YYYY-MM` 或 `YYYY-MM-DD`，结果归到当月 1 日。
 *
 * Calendar 的 panelValue 允许两种写法（母版如此），统一在这里收敛，
 * 免得四框架各写一次「先试月份格式再试日期格式」。
 */
export function parseMonthValue(input: string | null | undefined): Date | null {
  return parseDateValue(input, { monthOnly: true }) ?? parseDateValue(input);
}

/** 按 Time 组件的 token 表格式化日期；`[literal]` 转义与数字 token 都在那边。 */
export function formatDateValue(date: Date, format: string, locale: TimeLocale = 'en'): string {
  return formatTime(date, format, locale);
}

/**
 * 日格子的**无障碍名**。
 *
 * 不能直接用 `YYYY-MM-DD`：格子上可见的是「1」这样的数字，而 `2026-06-01`
 * 里只有 `01`，没有独立的 `1` —— axe 的 label-content-name-mismatch 会判定
 * 「可见文本没出现在名称里」，语音控制用户念「点击 1」时匹配不到这个格子。
 *
 * 中文用「2026年6月1日」，英文用「June 1, 2026」：两种都含可见数字。
 */
export function formatDayLabel(date: Date, locale: TimeLocale = 'zh-cn'): string {
  return formatDateValue(date, locale === 'zh-cn' ? 'YYYY年M月D日' : 'MMMM D, YYYY', locale);
}

const ZH_WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
const EN_WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

/** 表头：周日起始的 7 个短名。 */
export function weekdayLabels(locale: TimeLocale = 'en'): string[] {
  return locale === 'zh-cn' ? [...ZH_WEEKDAYS] : [...EN_WEEKDAYS];
}

const ZH_MONTHS = [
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

const EN_MONTHS = [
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

/** 月份面板的 12 个标签。 */
export function monthLabels(locale: TimeLocale = 'en'): string[] {
  return locale === 'zh-cn' ? [...ZH_MONTHS] : [...EN_MONTHS];
}

export interface CalendarCell {
  /** 该格对应的日期（0 点） */
  date: Date;
  /** `YYYY-MM-DD` */
  key: string;
  /** 是否属于上／下月的补齐格 */
  outside: boolean;
  /** 网格内的线性下标 0..41 */
  index: number;
}

/**
 * 某个月的 42 格网格。
 *
 * 起点是本月 1 日所在周的周日，因此前几格是上月的日期；末尾补到下月。
 */
export function monthMatrix(viewDate: Date): CalendarCell[] {
  const first = startOfMonth(viewDate);
  const offset = first.getDay();
  const gridStart = addDays(first, -offset);
  return Array.from({ length: CALENDAR_CELLS }, (_, index) => {
    const date = addDays(gridStart, index);
    return {
      date,
      key: toDayValue(date),
      outside: !sameMonth(date, first),
      index,
    };
  });
}

/** 网格中第一个格子的日期（本月的网格起点）。 */
export function gridStartOf(viewDate: Date): Date {
  const first = startOfMonth(viewDate);
  return addDays(first, -first.getDay());
}

/**
 * 年份面板的 12 个年份：以 `viewDate` 所在年份所属的十二年区间为基准。
 *
 * 区间按 12 对齐（2026 → 2016..2027 这样的整除边界），这样翻页时年份块的起点稳定，
 * 不会因为当前年份不同而每次刷新换一个分组。
 */
export function yearGrid(viewDate: Date): number[] {
  const base = viewDate.getFullYear();
  const start = base - (base % 12);
  return Array.from({ length: 12 }, (_, index) => start + index);
}

export interface DateRange {
  start: Date;
  end: Date;
}

/** 归一化范围：两端顺序颠倒时交换。 */
export function normalizeRange(a: Date, b: Date): DateRange {
  return isAfterDay(a, b) ? { start: b, end: a } : { start: a, end: b };
}

export interface RangeSelectionState {
  /** 已确定的开始日期 */
  rangeStart: Date | null;
  /** 已确定的结束日期 */
  rangeEnd: Date | null;
  /** 悬停预览的日期（决定未完成范围的高亮终点） */
  hover: Date | null;
}

export interface RangeCellState {
  isStart: boolean;
  isEnd: boolean;
  inRange: boolean;
}

/**
 * 某一格在范围选择里的高亮状态。
 *
 * 进行中的选择优先于已选范围：点下开始日期后，悬停到哪一天就以哪一天为预览终点；
 * 悬停到开始日之前时反向预览（悬停日成为起点）。这与母版一致。
 */
export function resolveRangeCell(
  cell: Date,
  selection: RangeSelectionState,
  selected: DateRange | null,
): RangeCellState {
  const { rangeStart, rangeEnd, hover } = selection;

  let start: Date | null = null;
  let end: Date | null = null;

  if (rangeStart) {
    if (rangeEnd) {
      ({ start, end } = normalizeRange(rangeStart, rangeEnd));
    } else if (hover && isBeforeDay(hover, rangeStart)) {
      ({ start, end } = normalizeRange(hover, rangeStart));
    } else {
      ({ start, end } = normalizeRange(
        rangeStart,
        hover && isAfterDay(hover, rangeStart) ? hover : rangeStart,
      ));
    }
  } else if (selected) {
    ({ start, end } = normalizeRange(selected.start, selected.end));
  }

  if (!start || !end) return { isStart: false, isEnd: false, inRange: false };

  return {
    isStart: sameDay(cell, start),
    isEnd: sameDay(cell, end),
    inRange: isBetweenDay(cell, start, end),
  };
}

/** 一次点击对范围选择状态的推进结果。 */
export interface RangeClickResult {
  rangeStart: Date | null;
  rangeEnd: Date | null;
  /** 是否已凑齐两端，可以提交 */
  complete: boolean;
}

/**
 * 范围模式下点击某一天：第一次定起点，第二次定终点；第二次早于起点时改以它为起点。
 * 已经凑齐两端后再点，则以新点击作为新的起点重新开始。
 */
export function advanceRangeClick(
  current: { rangeStart: Date | null; rangeEnd: Date | null },
  clicked: Date,
): RangeClickResult {
  if (current.rangeStart && current.rangeEnd) {
    return { rangeStart: clicked, rangeEnd: null, complete: false };
  }
  if (!current.rangeStart) {
    return { rangeStart: clicked, rangeEnd: null, complete: false };
  }
  if (isBeforeDay(clicked, current.rangeStart)) {
    return { rangeStart: clicked, rangeEnd: null, complete: false };
  }
  return { rangeStart: current.rangeStart, rangeEnd: clicked, complete: true };
}

export interface CalendarEventInput {
  /** 开始日期，`YYYY-MM-DD` */
  start: string;
  /** 结束日期，省略时等同开始 */
  end?: string;
  /** 颜色修饰符 */
  color?: string;
}

/**
 * 一段跨天事项在某一周里的可见片段。
 *
 * 跨天事项按自然日铺开，按周切成不超过 7 列的片段；片段跨周时，
 * 首片标 `continuesFrom=false`（时间只在这里显示一次），续接片为 true。
 */
export interface CalendarEventSegment {
  /** 事项在输入数组里的下标，用于取标题等内容 */
  eventIndex: number;
  /** 片段所在的行（0 起） */
  row: number;
  /** 起始列 0..6 */
  column: number;
  /** 跨列数 1..7 */
  span: number;
  /** 是否是跨周后的续接片段 */
  continuesFrom: boolean;
  /** 是否在本周之后还有续接 */
  continuesTo: boolean;
  /** 该片段内的首个网格下标（绝对 0..41） */
  firstIndex: number;
  /** 该片段内的最后一个网格下标 */
  lastIndex: number;
}

export interface CalendarLayout {
  /** 按周展开后的片段，按时间顺序（firstIndex 升序）；同一起点按 row 升序 */
  segments: CalendarEventSegment[];
  /** 每个网格下标上被折叠掉的事项数（超过 CALENDAR_MAX_EVENT_ROWS 的部分） */
  overflow: number[];
}

/**
 * 把事项铺到 6 周 × 7 列的网格上。
 *
 * 算法：先按天展开为闭区间 [from, to]（以网格起点为 0），再按周切段，
 * 每段在所属周内贪心找第一个空闲行；两周都占满的部分记入 `overflow`。
 * 同一周内先到先得，因此输入顺序即优先级。
 *
 * 传 `maxRows` 可放宽行数上限（0 表示不限），便于测试与自定义布局。
 */
export function layoutCalendarEvents(
  events: readonly CalendarEventInput[],
  gridStart: Date,
  maxRows: number = CALENDAR_MAX_EVENT_ROWS,
): CalendarLayout {
  const base = dayNumber(gridStart);
  // 三维占用表：周 × 行 × 列。每格独立，因为跨天段要在整段上标记占用。
  const occupied: boolean[][][] = Array.from({ length: CALENDAR_ROWS }, () =>
    Array.from({ length: maxRows }, () => new Array<boolean>(CALENDAR_COLS).fill(false)),
  );
  const overflow = new Array<number>(CALENDAR_CELLS).fill(0);
  const segments: CalendarEventSegment[] = [];

  events.forEach((event, eventIndex) => {
    const start = parseDateValue(event.start);
    if (!start) return;

    const from = Math.max(0, dayNumber(start) - base);
    let to = event.end
      ? dayNumber(parseDateValue(event.end) ?? start) - base
      : dayNumber(start) - base;
    // 结束早于开始是非法输入：收敛成单日，而不是把整条事项丢掉。
    if (to < from) to = from;
    to = Math.min(CALENDAR_CELLS - 1, to);
    if (to < 0 || from > CALENDAR_CELLS - 1) return;

    for (let week = 0; week < CALENDAR_ROWS; week += 1) {
      const weekStart = week * CALENDAR_COLS;
      const weekEnd = weekStart + CALENDAR_COLS - 1;
      if (to < weekStart || from > weekEnd) continue;

      const segFrom = Math.max(from, weekStart);
      const segTo = Math.min(to, weekEnd);
      const column = segFrom - weekStart;
      const span = segTo - segFrom + 1;

      // 在本周内找一个能放下整段的空闲行。
      let row = -1;
      for (let candidate = 0; candidate < maxRows; candidate += 1) {
        let free = true;
        for (let cell = column; cell < column + span; cell += 1) {
          if (occupied[week]?.[candidate]?.[cell]) {
            free = false;
            break;
          }
        }
        if (free && occupied[week]?.[candidate] !== undefined) {
          row = candidate;
          break;
        }
      }

      if (row === -1) {
        // 本周没有空行：整段都折叠成 +N。
        for (let cell = column; cell < column + span; cell += 1) {
          const index = weekStart + cell;
          overflow[index] = (overflow[index] ?? 0) + 1;
        }
        continue;
      }

      for (let cell = column; cell < column + span; cell += 1) {
        occupied[week][row][cell] = true;
      }

      segments.push({
        eventIndex,
        row,
        column,
        span,
        continuesFrom: segFrom !== from,
        continuesTo: segTo !== to,
        firstIndex: segFrom,
        lastIndex: segTo,
      });
    }
  });

  // 按时间顺序排，而不是按行排：跨周的两段 row 都从 0 开始，按行排会让它们交错，
  // 调用方按数组顺序读就得不到「从早到晚」。同一格内的上下顺序仍由 row 决定。
  segments.sort((a, b) => a.firstIndex - b.firstIndex || a.row - b.row);
  return { segments, overflow };
}

/**
 * 拖拽创建时的区间：按下与松手所在的两格。
 *
 * 拖动方向不限，起点晚于终点时交换；结果总是闭区间。
 */
export function resolveDragRange(
  first: Date,
  second: Date,
): { start: string; end: string } {
  const { start, end } = normalizeRange(first, second);
  return { start: toDayValue(start), end: toDayValue(end) };
}

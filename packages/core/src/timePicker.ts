import { formatTime } from './time.js';

/**
 * TimePicker 的纯行为。
 *
 * 与 Time 共用 `time.ts` 的 token 展开（同一个 `format` 在两处必须输出同一串），
 * 但值本身是「没有日期的一天内时刻」，因此这里只处理时分秒：
 *
 * - 严格解析 `HH:mm:ss`，拒绝 24:00 / 09:60 这类越界值（不引入 dayjs）
 * - 序列化总是补零到 `HH:mm:ss`，与输入写法无关
 * - 列项按步进过滤、滚动偏移、面板方向 —— 四框架必须逐字一致
 */

export interface TimePart {
  /** 0–23 */
  h: number;
  /** 0–59 */
  m: number;
  /** 0–59 */
  s: number;
}

/** 列项高度（含间距）。与样式里的 `height` + `gap` 对齐，滚动居中依赖它。 */
export const TIME_PICKER_ITEM_HEIGHT = 38;

/** 三列面板的宽度；只有时/分两列时收窄。 */
export const TIME_PICKER_PANEL_WIDTH = 248;
export const TIME_PICKER_PANEL_WIDTH_NO_SECONDS = 172;

/** 面板高度的估计值，只用于判断向上还是向下展开。 */
export const TIME_PICKER_PANEL_HEIGHT = 320;

/**
 * 时间值没有日期。固定锚点让格式化不受宿主时区当天夏令时的影响；
 * 用本地时间构造，`getHours()` 读回的就是写入的值。
 */
const ANCHOR_DATE = [2000, 0, 1] as const;

/** 1–2 位字段，秒可省略 —— 与两版存量的宽松度一致。 */
const TIME_PATTERN = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/;

const pad = (value: number): string => String(value).padStart(2, '0');

/** 解析 `H:m` / `HH:mm` / `HH:mm:ss`；越界或格式不符返回 null。 */
export function parseTimeValue(value: string | null | undefined): TimePart | null {
  if (!value) return null;

  const match = TIME_PATTERN.exec(value.trim());
  if (!match) return null;

  const h = Number(match[1]);
  const m = Number(match[2]);
  const s = match[3] === undefined ? 0 : Number(match[3]);

  if (h > 23 || m > 59 || s > 59) return null;
  return { h, m, s };
}

/** 序列化总是补零：`9:5` 进，`09:05:00` 出。 */
export function toTimeValue(part: TimePart): string {
  return `${pad(part.h)}:${pad(part.m)}:${pad(part.s)}`;
}

/**
 * 把时分秒挂到锚点日期上，用 Time 组件同一套 token 展开。
 *
 * locale 只影响月份与星期名；时间 token 与之无关，这里固定 `en`。
 */
export function formatTimeValue(part: TimePart, format: string): string {
  const [year, month, day] = ANCHOR_DATE;
  const date = new Date(year, month, day, part.h, part.m, part.s);
  return formatTime(date, format, 'en');
}

/**
 * `format` 是否要求显示秒列。
 *
 * 只看未转义的 token：`[ss]` 是字面量，不算；单个 `s` 也不触发（它只影响格式串）。
 */
export function hasSecondsToken(format: string): boolean {
  return format.replace(/\[[^\]]*]/g, '').includes('ss');
}

/** 按步进取出的列项；步进 <= 0 时按 1 处理，与存量一致。 */
function steppedValues(max: number, step: number): number[] {
  const safeStep = Math.max(1, Math.floor(step) || 1);
  const values: number[] = [];
  for (let value = 0; value < max; value += safeStep) values.push(value);
  return values;
}

export interface TimeStepOptions {
  hours?: number;
  minutes?: number;
  seconds?: number;
}

/** 面板三列的内容；`format` 不含 `ss` 时秒列为空数组。 */
export function timePartOptions(
  format: string,
  steps: TimeStepOptions = {},
): { hours: number[]; minutes: number[]; seconds: number[] } {
  return {
    hours: steppedValues(24, steps.hours ?? 1),
    minutes: steppedValues(60, steps.minutes ?? 1),
    seconds: hasSecondsToken(format) ? steppedValues(60, steps.seconds ?? 1) : [],
  };
}

/**
 * 把某个值滚到列表中央所需的 `scrollTop`。
 *
 * 列表项按步进排列，因此索引是 `floor(value / step)`。结果不小于 0；
 * 上界交给浏览器（它会按实际内容高度收敛）。
 */
export function timeListScrollTop(
  value: number,
  step: number,
  listHeight: number,
  itemHeight: number = TIME_PICKER_ITEM_HEIGHT,
): number {
  const safeStep = Math.max(1, Math.floor(step) || 1);
  const index = Math.floor(value / safeStep);
  return Math.max(0, index * itemHeight - listHeight / 2 + itemHeight / 2);
}

export type TimePanelSide = 'below' | 'above';
/** start 贴触发区左缘，end 贴右缘。 */
export type TimePanelAlign = 'start' | 'end';

export interface TimePanelRect {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface TimePanelPlacementInput {
  trigger: TimePanelRect;
  viewport: { width: number; height: number };
  /** 面板宽度；用来判断右对齐还是左对齐。 */
  panelWidth: number;
  panelHeight?: number;
}

export interface TimePanelPlacement {
  side: TimePanelSide;
  align: TimePanelAlign;
}

/**
 * 面板方向：优先向下，下方放不下且上方更宽裕时向上；右侧放不下就右对齐。
 *
 * 与 Select 的 `computeDropdownGeometry` 分开：那里下拉与触发区同宽、恒贴左，
 * 这里面板是固定宽度、可能右对齐，两者的对齐语义不同。
 */
export function computeTimePanelPlacement(input: TimePanelPlacementInput): TimePanelPlacement {
  const { trigger, viewport, panelWidth } = input;
  const panelHeight = input.panelHeight ?? TIME_PICKER_PANEL_HEIGHT;

  const spaceBelow = viewport.height - trigger.bottom;
  const spaceAbove = trigger.top;
  // 下方放不下且上方更宽裕才翻转；相等时保持向下。
  const side: TimePanelSide =
    trigger.bottom + panelHeight > viewport.height && spaceAbove > spaceBelow ? 'above' : 'below';

  const align: TimePanelAlign =
    trigger.left + panelWidth > viewport.width ? 'end' : 'start';

  return { side, align };
}

'use client';

import {
  addDays,
  addMonths,
  formatDateValue,
  formatDayLabel,
  gridStartOf,
  isBetweenDay,
  isControlled,
  layoutCalendarEvents,
  monthMatrix,
  normalizeRange,
  parseDateValue,
  parseMonthValue,
  resolveDragRange,
  sameMonth,
  sameDay,
  startOfMonth,
  toDayValue,
  toMonthValue,
  weekdayLabels,
  type CalendarEventSegment,
  type TimeLocale,
} from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from '@animal-island/react-icons';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';

import { cx } from '../internal/attrs.js';
import { useScopedMessages } from '../internal/environment.js';

export type CalendarColor = 'teal' | 'amber' | 'coral' | 'green' | 'purple';

/** 日历事项：单日只传 start，跨天再传 end。 */
export interface CalendarEvent {
  /** 事项内容 */
  title: ReactNode;
  /** 开始日期 `YYYY-MM-DD` */
  start: string;
  /** 结束日期，省略时等同开始 */
  end?: string;
  /** 颜色修饰符 */
  color?: CalendarColor;
}

export interface CalendarProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange' | 'defaultValue'> {
  /** 选中的日期 `YYYY-MM-DD`（受控） */
  value?: string;
  /** 非受控的初始选中日期；不传时默认选中今天 */
  defaultValue?: string;
  /** 面板展示的月份 `YYYY-MM`（受控） */
  panelValue?: string;
  /** 非受控的初始展示月份 */
  defaultPanelValue?: string;
  /** 点选日期时触发 */
  onChange?: (date: string) => void;
  /** 面板月份变化时触发 */
  onPanelChange?: (month: string) => void;
  /** 事项列表 */
  events?: CalendarEvent[];
  /** 事项条上展示起始时间（HH:mm） */
  showEventTime?: boolean;
  /** 允许按住日期格拖到另一格创建事项 */
  draggableEvents?: boolean;
  /** 拖拽结束时触发，参数为归一化后的 [开始, 结束] */
  onEventCreate?: (start: string, end: string) => void;
  /** 星期表头与标题的语言 */
  locale?: TimeLocale;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['calendar']>;
  /** 无可见标题时的无障碍名 */
  ariaLabel?: string;
  /** 关联外部可见 label 的 id */
  ariaLabelledby?: string;
}

interface DragState {
  anchor: Date;
  head: Date;
}

/**
 * Calendar —— L1（tools/contracts/contracts/calendar.ts）。
 *
 * 月网格、跨周切段与行分配全部来自 `@animal-island/core` 的 `calendar.ts`
 * （与 DatePicker 共用）。这里只负责选中、翻月、键盘光标与拖拽记录。
 *
 * 不做母版那种按面板宽度线性缩放：行高与字号固定，宽度铺满父容器。
 */
export function Calendar({
  value,
  defaultValue,
  panelValue,
  defaultPanelValue,
  onChange,
  onPanelChange,
  events = [],
  showEventTime = true,
  draggableEvents = false,
  onEventCreate,
  locale = 'zh-cn',
  messages,
  ariaLabel,
  ariaLabelledby,
  className,
  ...rest
}: CalendarProps) {
  const text = useScopedMessages('calendar', messages);

  const [innerValue, setInnerValue] = useState<string | null>(defaultValue ?? null);
  const [innerPanel, setInnerPanel] = useState<Date>(
    () =>
      parseMonthValue(defaultPanelValue) ?? startOfMonth(new Date()),
  );
  const [focusDate, setFocusDate] = useState<Date>(
    () => parseDateValue(defaultValue) ?? startOfMonth(new Date()),
  );
  const [drag, setDrag] = useState<DragState | null>(null);
  // 「今天」在渲染期读取会让 SSR 与客户端首帧不一致；挂载后再取。
  const [today, setToday] = useState<Date | null>(null);

  const rootRef = useRef<HTMLDivElement | null>(null);
  /**
   * 键盘移动光标后要把 DOM 焦点搬到新的 active 格子。
   *
   * 翻月会重建整张网格，旧格子被卸载，焦点落回 body —— 下一次按键就变成
   * 页面滚动而不是翻月。这里用标记区分「键盘移动」与「点击 / 受控赋值」，
   * 只在键盘移动后抢一次焦点。
   */
  const pendingFocusRef = useRef(false);

  useEffect(() => setToday(new Date()), []);

  const controlled = isControlled(value);
  const selectedValue = controlled ? (value ?? null) : innerValue;
  const selectedDate = parseDateValue(selectedValue);

  const controlledPanel = isControlled(panelValue);
  const viewDate = controlledPanel
    ? (parseMonthValue(panelValue) ?? innerPanel)
    : innerPanel;

  useEffect(() => {
    if (!pendingFocusRef.current) return;
    pendingFocusRef.current = false;
    // preventScroll：格子就在当前视口里，focus 不该顺带把页面滚一下。
    rootRef.current
      ?.querySelector<HTMLElement>('[data-part="cell"][data-active]')
      ?.focus({ preventScroll: true });
  }, [viewDate, focusDate]);

  const gridStart = gridStartOf(viewDate);
  const weeks = useMemo(() => monthMatrix(viewDate), [viewDate]);
  /**
   * 拖拽期间合成一条预览事项，与真实事项一起走同一套布局函数 ——
   * 这样拖动时它落在哪一行、跨几列，与松手后的结果完全一致。
   */
  const previewEvent = useMemo<CalendarEvent | null>(() => {
    if (!drag) return null;
    const { start, end } = resolveDragRange(drag.anchor, drag.head);
    if (start === end) return null;
    return { title: '', start, end, color: 'teal', preview: true } as CalendarEvent & {
      preview: boolean;
    };
  }, [drag]);

  const layout = useMemo(
    () => layoutCalendarEvents(previewEvent ? [...events, previewEvent] : events, gridStart),
    [events, gridStart, previewEvent],
  );

  const changePanel = (next: Date) => {
    if (!controlledPanel) setInnerPanel(startOfMonth(next));
    onPanelChange?.(toMonthValue(next));
  };

  const pick = (date: Date) => {
    const next = toDayValue(date);
    if (!controlled) setInnerValue(next);
    onChange?.(next);
    // 点选上下月补位格时，面板跟着到该日期所在月份 —— 否则选中的日子
    // 不在视野里，看起来像没响应。
    if (!sameMonth(date, viewDate)) changePanel(date);
  };

  // 受控值变化时把光标同步过去。
  useEffect(() => {
    const next = parseDateValue(selectedValue);
    if (next) setFocusDate(next);
  }, [selectedValue]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as const;
    const delta = step[event.key as keyof typeof step];

    if (delta !== undefined) {
      event.preventDefault();
      pendingFocusRef.current = true;
      const next = addDays(focusDate, delta);
      setFocusDate(next);
      if (next.getMonth() !== viewDate.getMonth() || next.getFullYear() !== viewDate.getFullYear()) {
        changePanel(next);
      }
      return;
    }

    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      pendingFocusRef.current = true;
      const next = addMonths(focusDate, event.key === 'PageUp' ? -1 : 1);
      setFocusDate(next);
      changePanel(next);
      return;
    }

    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      pendingFocusRef.current = true;
      const next = addDays(focusDate, event.key === 'Home' ? -focusDate.getDay() : 6 - focusDate.getDay());
      setFocusDate(next);
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      // 格子是原生 button，click 已经处理选中；这里只拦冒泡到滚动容器。
      if ((event.target as HTMLElement).getAttribute('data-part') !== 'cell') {
        event.preventDefault();
        pick(focusDate);
      }
    }
  };

  /** 拖拽经过的格子：闭区间内都标 data-in-range。 */
  const inDragRange = (date: Date): boolean => {
    if (!drag) return false;
    const { start, end } = normalizeRange(drag.anchor, drag.head);
    return sameDay(date, start) || sameDay(date, end) || isBetweenDay(date, start, end);
  };

  const handlePointerDown = (date: Date) => (event: PointerEvent<HTMLElement>) => {
    if (!draggableEvents) return;
    // 只在主键按下时开始拖拽；右键与中键不参与。
    if (event.button !== 0) return;
    setDrag({ anchor: date, head: date });
  };

  const handlePointerEnter = (date: Date) => () => {
    if (!drag) return;
    setDrag({ anchor: drag.anchor, head: date });
  };

  const endDrag = () => {
    if (!drag) return;
    const range = resolveDragRange(drag.anchor, drag.head);
    setDrag(null);
    if (range.start !== range.end || drag.anchor.getTime() !== drag.head.getTime()) {
      onEventCreate?.(range.start, range.end);
    }
  };

  const segmentsByWeek = (weekIndex: number): CalendarEventSegment[] =>
    layout.segments.filter((segment) => segment.firstIndex >= weekIndex * 7 && segment.firstIndex < (weekIndex + 1) * 7);

  const weekdays = weekdayLabels(locale);
  const title =
    locale === 'zh-cn'
      ? `${viewDate.getFullYear()}年${viewDate.getMonth() + 1}月`
      : formatDateValue(startOfMonth(viewDate), 'MMMM YYYY', locale);

  return (
    <div
      {...rest}
      ref={rootRef}
      data-part="root"
      className={cx('animal-calendar', className)}
      // 根节点是「日历」这个整体（含导航与周标题），用 group；
      // 真正的 grid 是下面的日期格子容器。此前把 grid 挂在根上，
      // 导致 grid 的直接子元素里混着 header / nav，axe 报
      // aria-required-children（critical）。
      role="group"
      aria-label={ariaLabel ?? text.ariaLabel}
      aria-labelledby={ariaLabelledby}
      {...(drag ? { 'data-dragging': '' } : {})}
      onKeyDown={handleKeyDown}
      onPointerUp={endDrag}
      onPointerLeave={endDrag}
    >
      <div data-part="header" className="animal-calendar__header">
        <div data-part="nav" className="animal-calendar__nav">
          <button
            type="button"
            data-part="prevYear"
            className="animal-calendar__prev-year"
            aria-label={text.prevYear}
            onClick={() => changePanel(addMonths(viewDate, -12))}
          >
            <ChevronLeftIcon size={14} />
          </button>
          <button
            type="button"
            data-part="prev"
            className="animal-calendar__prev"
            aria-label={text.prevMonth}
            onClick={() => changePanel(addMonths(viewDate, -1))}
          >
            <ChevronLeftIcon size={16} />
          </button>
        </div>

        <div data-part="title" className="animal-calendar__title">
          <CalendarIcon data-part="icon" className="animal-calendar__icon" size={16} />
          <span>{title}</span>
        </div>

        <div data-part="nav" className="animal-calendar__nav">
          <button
            type="button"
            data-part="today"
            className="animal-calendar__today"
            onClick={() => {
              const now = today ?? new Date();
              changePanel(startOfMonth(now));
              setFocusDate(now);
              pick(now);
            }}
          >
            {text.today}
          </button>
          <button
            type="button"
            data-part="next"
            className="animal-calendar__next"
            aria-label={text.nextMonth}
            onClick={() => changePanel(addMonths(viewDate, 1))}
          >
            <ChevronRightIcon size={16} />
          </button>
          <button
            type="button"
            data-part="nextYear"
            className="animal-calendar__next-year"
            aria-label={text.nextYear}
            onClick={() => changePanel(addMonths(viewDate, 12))}
          >
            <ChevronRightIcon size={14} />
          </button>
        </div>
      </div>

      <div data-part="weekRow" className="animal-calendar__week-row">
        {weekdays.map((label) => (
          <div key={label} data-part="weekCell" className="animal-calendar__week-cell">
            {label}
          </div>
        ))}
      </div>

      {/* grid 需要 row 中间层，否则 gridcell 找不到 ARIA 父级
          （axe: aria-required-parent，critical）。
          这里必须用 JSX 块注释：写在子元素区的 `//` 会变成文本节点渲染出来。 */}
      <div data-part="grid" className="animal-calendar__grid" role="grid">
        {Array.from({ length: 6 }, (_, weekIndex) => {
          const cells = weeks.slice(weekIndex * 7, (weekIndex + 1) * 7);
          return (
            <div
              key={weekIndex}
              data-part="week"
              className="animal-calendar__week"
              role="row"
            >
              {cells.map((cell) => {
                const isSelected = Boolean(selectedDate && sameDay(cell.date, selectedDate));
                const isActive = sameDay(cell.date, focusDate);
                return (
                  <button
                    key={cell.key}
                    type="button"
                    data-part="cell"
                    className="animal-calendar__cell"
                    role="gridcell"
                    tabIndex={isActive ? 0 : -1}
                    aria-selected={isSelected}
                    aria-label={formatDayLabel(cell.date, locale)}
                    data-outside={cell.outside ? '' : undefined}
                    data-today={today && sameDay(cell.date, today) ? '' : undefined}
                    data-selected={isSelected ? '' : undefined}
                    data-active={isActive ? '' : undefined}
                    data-in-range={inDragRange(cell.date) ? '' : undefined}
                    onClick={() => {
                      setFocusDate(cell.date);
                      pick(cell.date);
                    }}
                    onPointerDown={handlePointerDown(cell.date)}
                    onPointerEnter={handlePointerEnter(cell.date)}
                  >
                    <span data-part="dayNumber" className="animal-calendar__day-number">
                      {cell.date.getDate()}
                    </span>
                  </button>
                );
              })}

              <div data-part="events" className="animal-calendar__events">
                {segmentsByWeek(weekIndex).map((segment) => {
                  // 预览事项追加在末尾，索引越界说明它就是预览。
                  const isPreview = previewEvent !== null && segment.eventIndex === events.length;
                  const event = isPreview ? previewEvent : events[segment.eventIndex];
                  if (!event) return null;
                  return (
                    <div
                      key={`${segment.eventIndex}-${segment.firstIndex}`}
                      data-part="event"
                      className={cx(
                        'animal-calendar__event',
                        event.color && `animal-calendar__event--${event.color}`,
                      )}
                      data-continues-from={segment.continuesFrom ? '' : undefined}
                      data-continues-to={segment.continuesTo ? '' : undefined}
                      data-preview={isPreview ? '' : undefined}
                      style={
                        {
                          '--calendar-column': segment.column,
                          '--calendar-span': segment.span,
                          '--calendar-row': segment.row,
                        } as CSSProperties
                      }
                      title={typeof event.title === 'string' ? event.title : undefined}
                    >
                      {!isPreview && showEventTime && !segment.continuesFrom && (
                        <span data-part="eventTime" className="animal-calendar__event-time">
                          {eventTimeOf(event.start)}
                        </span>
                      )}
                      {!isPreview && (
                        <span data-part="eventTitle" className="animal-calendar__event-title">
                          {event.title}
                        </span>
                      )}
                    </div>
                  );
                })}

                {/* 溢出的 +N 挂在对应格子的最后一排事项行上。 */}
                {Array.from({ length: 7 }, (_, offset) => {
                  const count = layout.overflow[weekIndex * 7 + offset] ?? 0;
                  if (count === 0) return null;
                  return (
                    <span
                      key={offset}
                      data-part="overflow"
                      className="animal-calendar__overflow"
                      style={
                        {
                          '--calendar-column': offset,
                        } as CSSProperties
                      }
                      aria-label={text.overflow.replace('{count}', String(count))}
                    >
                      {`+${count}`}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** 事项的起始时刻：只有带 `HH:mm` 的日期字符串才展示，纯日期不显示时间。 */
function eventTimeOf(start: string): string {
  const match = /[T ](\d{1,2}):(\d{2})/.exec(start);
  return match ? `${match[1]!.padStart(2, '0')}:${match[2]}` : '';
}

Calendar.displayName = 'Calendar';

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
  sameDay,
  sameMonth,
  startOfMonth,
  toDayValue,
  toMonthValue,
  weekdayLabels,
  type CalendarCell,
  type TimeLocale,
} from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from '@animal-island/solid-icons';
import { For, Show, createEffect, createMemo, createSignal, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

import { useScopedMessages } from '../internal/environment.js';

const cls = (...values: (string | false | undefined | null)[]) => values.filter(Boolean).join(' ');

export type CalendarColor = 'teal' | 'amber' | 'coral' | 'green' | 'purple';

/** 日历事项：单日只传 start，跨天再传 end。 */
export interface CalendarEvent {
  /** 事项内容 */
  title: JSX.Element;
  /** 开始日期 `YYYY-MM-DD` */
  start: string;
  /** 结束日期，省略时等同开始 */
  end?: string;
  /** 颜色修饰符 */
  color?: CalendarColor;
}

export interface CalendarProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'onChange' | 'defaultValue'> {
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
  class?: string;
}

/**
 * Calendar —— L1（tools/contracts/contracts/calendar.ts）。
 *
 * 月网格、跨周切段与行分配全部来自 core 的 `calendar.ts`（与 DatePicker 共用）。
 * 不解构 props（保持响应性）。
 */
export function Calendar(props: CalendarProps): JSX.Element {
  const rest = omit(
    props,
    'value',
    'defaultValue',
    'panelValue',
    'defaultPanelValue',
    'onChange',
    'onPanelChange',
    'events',
    'showEventTime',
    'draggableEvents',
    'onEventCreate',
    'locale',
    'messages',
    'ariaLabel',
    'ariaLabelledby',
    'class',
  );

  const text = useScopedMessages('calendar', () => props.messages);
  const locale = () => props.locale ?? 'zh-cn';

  const [innerValue, setInnerValue] = createSignal<string | null>(props.defaultValue ?? null);
  const [innerPanel, setInnerPanel] = createSignal<Date>(
    parseMonthValue(props.defaultPanelValue) ?? startOfMonth(new Date()),
  );
  const [focusDate, setFocusDate] = createSignal<Date>(
    parseDateValue(props.defaultValue) ?? startOfMonth(new Date()),
  );
  const [drag, setDrag] = createSignal<{ anchor: Date; head: Date } | null>(null);
  const [today, setToday] = createSignal<Date | null>(null);
  let rootEl: HTMLDivElement | undefined;
  /**
   * 键盘移动光标后要把 DOM 焦点搬到新的 active 格子。
   *
   * 翻月会重建整张网格，旧格子被卸载，焦点落回 body —— 下一次按键就变成
   * 页面滚动而不是翻月。标记只由键盘分支置位，点击与受控赋值不抢焦点。
   */
  /**
   * 键盘移动光标后把 DOM 焦点搬到新的 active 格子。
   *
   * 翻月会重建整张网格，旧格子被卸载，焦点落回 body —— 下一次按键就变成
   * 页面滚动而不是翻月。翻月是两次同步写入（先移动光标，再换月份），
   * 等下一帧两次更新都落地后再搬。
   */
  const scheduleFocus = () => {
    requestAnimationFrame(() => {
      rootEl
        ?.querySelector<HTMLElement>('[data-part="cell"][data-active]')
        ?.focus({ preventScroll: true });
    });
  };

  createEffect(
    () => null,
    () => {
      setToday(new Date());
    },
  );

  const controlled = () => isControlled(props.value);
  const selectedValue = () => (controlled() ? (props.value ?? null) : innerValue());
  const selectedDate = () => parseDateValue(selectedValue());

  const controlledPanel = () => isControlled(props.panelValue);
  const viewDate = () =>
    controlledPanel()
      ? (parseMonthValue(props.panelValue) ?? innerPanel())
      : innerPanel();

  const gridStart = createMemo(() => gridStartOf(viewDate()));
  const weeks = createMemo(() => monthMatrix(viewDate()));
  /**
   * 拖拽期间合成一条预览事项，与真实事项一起走同一套布局函数 ——
   * 这样拖动时它落在哪一行、跨几列，与松手后的结果完全一致。
   */
  const previewEvent = createMemo(() => {
    const current = drag();
    if (!current) return null;
    const { start, end } = resolveDragRange(current.anchor, current.head);
    if (start === end) return null;
    return { title: '', start, end, color: 'teal' as const, preview: true };
  });

  const layout = createMemo(() => {
    const base = props.events ?? [];
    const preview = previewEvent();
    return layoutCalendarEvents(preview ? [...base, preview] : base, gridStart());
  });

  /** 预览事项追加在数组末尾，索引越界即预览。 */
  const isPreview = (segment: { eventIndex: number }) =>
    previewEvent() !== null && segment.eventIndex === (props.events ?? []).length;

  const segmentEvent = (segment: { eventIndex: number }) =>
    isPreview(segment) ? previewEvent() : props.events?.[segment.eventIndex];

  const changePanel = (next: Date) => {
    if (!controlledPanel()) setInnerPanel(startOfMonth(next));
    props.onPanelChange?.(toMonthValue(next));
  };

  const pick = (date: Date) => {
    const next = toDayValue(date);
    if (!controlled()) setInnerValue(next);
    props.onChange?.(next);
    // 点选上下月补位格时，面板跟着到该日期所在月份。
    if (!sameMonth(date, viewDate())) changePanel(date);
  };

  // 受控值变化时把光标同步过去。
  createEffect(
    () => selectedValue(),
    (next) => {
      const parsed = parseDateValue(next);
      if (parsed) setFocusDate(parsed);
    },
  );

  const inDragRange = (date: Date) => {
    const current = drag();
    if (!current) return false;
    const { start, end } = normalizeRange(current.anchor, current.head);
    return sameDay(date, start) || sameDay(date, end) || isBetweenDay(date, start, end);
  };

  const handlePointerDown = (date: Date, event: PointerEvent) => {
    if (!props.draggableEvents) return;
    if (event.button !== 0) return;
    setDrag({ anchor: date, head: date });
  };

  const handlePointerEnter = (date: Date) => {
    const current = drag();
    if (!current) return;
    setDrag({ anchor: current.anchor, head: date });
  };

  const endDrag = () => {
    const current = drag();
    if (!current) return;
    const range = resolveDragRange(current.anchor, current.head);
    const moved = range.start !== range.end;
    setDrag(null);
    if (moved) props.onEventCreate?.(range.start, range.end);
  };

  const handleToday = () => {
    const now = today() ?? new Date();
    changePanel(startOfMonth(now));
    setFocusDate(now);
    pick(now);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const step: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    const delta = step[event.key];

    if (delta !== undefined) {
      event.preventDefault();
      const next = addDays(focusDate(), delta);
      setFocusDate(next);
      const view = viewDate();
      if (next.getMonth() !== view.getMonth() || next.getFullYear() !== view.getFullYear()) {
        changePanel(next);
      }
      scheduleFocus();
      return;
    }

    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      const next = addMonths(focusDate(), event.key === 'PageUp' ? -1 : 1);
      setFocusDate(next);
      changePanel(next);
      scheduleFocus();
      return;
    }

    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const current = focusDate();
      const next = addDays(current, event.key === 'Home' ? -current.getDay() : 6 - current.getDay());
      setFocusDate(next);
      scheduleFocus();
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      if ((event.target as HTMLElement)?.getAttribute('data-part') !== 'cell') {
        event.preventDefault();
        pick(focusDate());
      }
    }
  };

  /**
   * 每周 7 个格子。这里只放静态数据（日期），状态一律在模板里按需计算 ——
   * 若把 data-selected / data-in-range 这类状态塞进 memo，任何一次状态变化都会
   * 让 For 重建整行 DOM，焦点与 pointerenter 都会丢。
   */
  const weekRows = createMemo<CalendarCell[][]>(() =>
    Array.from({ length: 6 }, (_, weekIndex) =>
      weeks().slice(weekIndex * 7, (weekIndex + 1) * 7),
    ),
  );

  const isSelected = (date: Date) => Boolean(selectedDate() && sameDay(date, selectedDate()!));
  const isActive = (date: Date) => sameDay(date, focusDate());
  const isToday = (date: Date) => Boolean(today() && sameDay(date, today()!));

  const weekSegments = (weekIndex: number) =>
    layout().segments.filter(
      (segment) =>
        segment.firstIndex >= weekIndex * 7 && segment.firstIndex < (weekIndex + 1) * 7,
    );

  const title = () =>
    locale() === 'zh-cn'
      ? `${viewDate().getFullYear()}年${viewDate().getMonth() + 1}月`
      : formatDateValue(startOfMonth(viewDate()), 'MMMM YYYY', locale());

  const eventTimeOf = (start: string): string => {
    const match = /[T ](\d{1,2}):(\d{2})/.exec(start);
    return match ? `${match[1]!.padStart(2, '0')}:${match[2]}` : '';
  };

  return (
    <div
      {...rest}
      ref={rootEl}
      data-part="root"
      class={cls('animal-calendar', props.class)}
      role="group"
      aria-label={props.ariaLabel ?? text().ariaLabel}
      aria-labelledby={props.ariaLabelledby}
      data-dragging={drag() ? '' : undefined}
      onKeyDown={handleKeyDown}
      onPointerUp={endDrag}
      onPointerLeave={endDrag}
    >
      <div data-part="header" class="animal-calendar__header">
        <div data-part="nav" class="animal-calendar__nav">
          <button
            type="button"
            data-part="prevYear"
            class="animal-calendar__prev-year"
            aria-label={text().prevYear}
            onClick={() => changePanel(addMonths(viewDate(), -12))}
          >
            <ChevronLeftIcon size={14} />
          </button>
          <button
            type="button"
            data-part="prev"
            class="animal-calendar__prev"
            aria-label={text().prevMonth}
            onClick={() => changePanel(addMonths(viewDate(), -1))}
          >
            <ChevronLeftIcon size={16} />
          </button>
        </div>

        <div data-part="title" class="animal-calendar__title">
          <CalendarIcon data-part="icon" class="animal-calendar__icon" size={16} />
          <span>{title()}</span>
        </div>

        <div data-part="nav" class="animal-calendar__nav">
          <button
            type="button"
            data-part="today"
            class="animal-calendar__today"
            onClick={handleToday}
          >
            {text().today}
          </button>
          <button
            type="button"
            data-part="next"
            class="animal-calendar__next"
            aria-label={text().nextMonth}
            onClick={() => changePanel(addMonths(viewDate(), 1))}
          >
            <ChevronRightIcon size={16} />
          </button>
          <button
            type="button"
            data-part="nextYear"
            class="animal-calendar__next-year"
            aria-label={text().nextYear}
            onClick={() => changePanel(addMonths(viewDate(), 12))}
          >
            <ChevronRightIcon size={14} />
          </button>
        </div>
      </div>

      <div data-part="weekRow" class="animal-calendar__week-row">
        <For each={weekdayLabels(locale())}>
          {(label) => (
            <div data-part="weekCell" class="animal-calendar__week-cell">
              {label}
            </div>
          )}
        </For>
      </div>

      <div data-part="grid" class="animal-calendar__grid" role="grid">
        <For each={weekRows()}>
          {(cells, weekIndex) => (
            <div data-part="week" class="animal-calendar__week" role="row">
              <For each={cells}>
                {(cell) => {
                  const date = cell.date;
                  return (
                    <button
                      type="button"
                      data-part="cell"
                      class="animal-calendar__cell"
                      role="gridcell"
                      tabindex={isActive(date) ? 0 : -1}
                      aria-selected={isSelected(date) ? 'true' : 'false'}
                      aria-label={formatDayLabel(cell.date, locale())}
                      data-outside={cell.outside ? '' : undefined}
                      data-today={isToday(date) ? '' : undefined}
                      data-selected={isSelected(date) ? '' : undefined}
                      data-active={isActive(date) ? '' : undefined}
                      data-in-range={inDragRange(date) ? '' : undefined}
                      onClick={() => {
                        setFocusDate(date);
                        pick(date);
                      }}
                      onPointerDown={(event) => handlePointerDown(date, event)}
                      onPointerEnter={() => handlePointerEnter(date)}
                    >
                      <span data-part="dayNumber" class="animal-calendar__day-number">
                        {date.getDate()}
                      </span>
                    </button>
                  );
                }}
              </For>

              <div data-part="events" class="animal-calendar__events">
                <For each={weekSegments(weekIndex())}>
                  {(segment) => {
                    const event = () => segmentEvent(segment);
                    return (
                      <div
                        data-part="event"
                        class={cls(
                          'animal-calendar__event',
                          event()?.color && `animal-calendar__event--${event()?.color}`,
                        )}
                        data-continues-from={segment.continuesFrom ? '' : undefined}
                        data-continues-to={segment.continuesTo ? '' : undefined}
                        data-preview={isPreview(segment) ? '' : undefined}
                        style={{
                          '--calendar-column': segment.column,
                          '--calendar-span': segment.span,
                          '--calendar-row': segment.row,
                        }}
                        title={typeof event()?.title === 'string' ? (event()!.title as string) : undefined}
                      >
                        {!isPreview(segment) && props.showEventTime !== false && !segment.continuesFrom && (
                          <span data-part="eventTime" class="animal-calendar__event-time">
                            {eventTimeOf(event()?.start ?? '')}
                          </span>
                        )}
                        {!isPreview(segment) && (
                          <span data-part="eventTitle" class="animal-calendar__event-title">
                            {event()?.title}
                          </span>
                        )}
                      </div>
                    );
                  }}
                </For>

                <For each={layout().overflow.slice(weekIndex() * 7, (weekIndex() + 1) * 7)}>
                  {(count, offset) => (
                    <Show when={count > 0}>
                      <span
                        data-part="overflow"
                        class="animal-calendar__overflow"
                        style={{
                          '--calendar-column': offset(),
                        }}
                        aria-label={text().overflow.replace('{count}', String(count))}
                      >
                        {`+${count}`}
                      </span>
                    </Show>
                  )}
                </For>
              </div>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}

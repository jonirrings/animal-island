<script lang="ts">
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
    type CalendarEventSegment,
    type TimeLocale,
  } from '@animal-island/core';
  import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from '@animal-island/svelte-icons';
  import { untrack } from 'svelte';

  import { cx } from '../internal/attrs.js';
  import { scopedMessages, useLocale } from '../internal/environment.js';
  import type { CalendarProps } from './types.js';

  let {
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
    locale: localeProp,
    messages,
    ariaLabel,
    ariaLabelledby,
    className,
    class: klass,
    ...rest
  }: CalendarProps = $props();

  const localeCtx = useLocale();
  const locale = $derived<TimeLocale>(
    localeProp ?? (localeCtx.locale === 'en' ? 'en' : 'zh-cn'),
  );
  const text = $derived(scopedMessages('calendar', messages, localeCtx));

  // svelte-ignore state_referenced_locally
  let innerValue = $state<string | null>(defaultValue ?? null);
  // svelte-ignore state_referenced_locally
  let innerPanel = $state<Date>(
    parseMonthValue(defaultPanelValue) ?? startOfMonth(new Date()),
  );
  // svelte-ignore state_referenced_locally
  let focusDate = $state<Date>(parseDateValue(defaultValue) ?? startOfMonth(new Date()));
  let drag = $state<{ anchor: Date; head: Date } | null>(null);
  let rootEl = $state<HTMLElement | null>(null);
  /**
   * 键盘移动光标后要把 DOM 焦点搬到新的 active 格子。
   *
   * 翻月会重建整张网格，旧格子被卸载，焦点落回 body —— 下一次按键就变成
   * 页面滚动而不是翻月。标记只由键盘分支置位，点击与受控赋值不抢焦点。
   */
  let pendingFocus = false;

  $effect(() => {
    // 显式读取两个依赖，否则 effect 不会在光标或月份变化后重跑。
    viewDate;
    focusDate;
    if (!pendingFocus) return;
    pendingFocus = false;
    rootEl
      ?.querySelector<HTMLElement>('[data-part="cell"][data-active]')
      ?.focus({ preventScroll: true });
  });
  let today = $state<Date | null>(null);

  $effect(() => {
    today = new Date();
  });

  const controlled = $derived(isControlled(value));
  const selectedValue = $derived(controlled ? (value ?? null) : innerValue);
  const selectedDate = $derived(parseDateValue(selectedValue));

  const controlledPanel = $derived(isControlled(panelValue));
  const viewDate = $derived(
    controlledPanel
      ? (parseMonthValue(panelValue) ?? innerPanel)
      : innerPanel,
  );

  const gridStart = $derived(gridStartOf(viewDate));
  const weeks = $derived(monthMatrix(viewDate));
  /**
   * 拖拽期间合成一条预览事项，与真实事项一起走同一套布局函数 ——
   * 这样拖动时它落在哪一行、跨几列，与松手后的结果完全一致。
   */
  const previewEvent = $derived.by(() => {
    if (!drag) return null;
    const { start, end } = resolveDragRange(drag.anchor, drag.head);
    if (start === end) return null;
    return { title: '', start, end, color: 'teal' as const, preview: true };
  });

  const layout = $derived(
    layoutCalendarEvents(previewEvent ? [...events, previewEvent] : events, gridStart),
  );

  /** 预览事项追加在数组末尾，索引越界即预览。 */
  const isPreview = (segment: { eventIndex: number }) =>
    previewEvent !== null && segment.eventIndex === events.length;

  const segmentEvent = (segment: { eventIndex: number }) =>
    isPreview(segment) ? previewEvent : events[segment.eventIndex];

  const rootClass = $derived(cx('animal-calendar', className, klass));

  function changePanel(next: Date) {
    if (!controlledPanel) innerPanel = startOfMonth(next);
    onPanelChange?.(toMonthValue(next));
  }

  function pick(date: Date) {
    const next = toDayValue(date);
    if (!controlled) innerValue = next;
    onChange?.(next);
    // 点选上下月补位格时，面板跟着到该日期所在月份。
    if (!sameMonth(date, viewDate)) changePanel(date);
  }

  // 受控值变化时把光标同步过去。
  $effect(() => {
    const next = untrack(() => selectedValue);
    const parsed = parseDateValue(next);
    if (parsed && !sameDay(parsed, untrack(() => focusDate))) focusDate = parsed;
  });

  function inDragRange(date: Date): boolean {
    if (!drag) return false;
    const { start, end } = normalizeRange(drag.anchor, drag.head);
    return sameDay(date, start) || sameDay(date, end) || isBetweenDay(date, start, end);
  }

  function handlePointerDown(date: Date, event: PointerEvent) {
    if (!draggableEvents) return;
    if (event.button !== 0) return;
    drag = { anchor: date, head: date };
  }

  function handlePointerEnter(date: Date) {
    if (!drag) return;
    drag = { anchor: drag.anchor, head: date };
  }

  function endDrag() {
    if (!drag) return;
    const range = resolveDragRange(drag.anchor, drag.head);
    const moved = range.start !== range.end;
    drag = null;
    if (moved) onEventCreate?.(range.start, range.end);
  }

  function handleToday() {
    const now = today ?? new Date();
    changePanel(startOfMonth(now));
    focusDate = now;
    pick(now);
  }

  function handleKeyDown(event: KeyboardEvent) {
    const step: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    const delta = step[event.key];

    if (delta !== undefined) {
      event.preventDefault();
      pendingFocus = true;
      const next = addDays(focusDate, delta);
      focusDate = next;
      if (next.getMonth() !== viewDate.getMonth() || next.getFullYear() !== viewDate.getFullYear()) {
        changePanel(next);
      }
      return;
    }

    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      pendingFocus = true;
      const next = addMonths(focusDate, event.key === 'PageUp' ? -1 : 1);
      focusDate = next;
      changePanel(next);
      return;
    }

    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      pendingFocus = true;
      const next = addDays(focusDate, event.key === 'Home' ? -focusDate.getDay() : 6 - focusDate.getDay());
      focusDate = next;
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      if ((event.target as HTMLElement)?.getAttribute('data-part') !== 'cell') {
        event.preventDefault();
        pick(focusDate);
      }
    }
  }

  interface CellView {
    key: string;
    day: number;
    date: Date;
    outside: boolean;
    today: boolean;
    selected: boolean;
    active: boolean;
    inRange: boolean;
  }

  const cellRows = $derived<CellView[][]>(
    Array.from({ length: 6 }, (_, weekIndex) =>
      weeks.slice(weekIndex * 7, (weekIndex + 1) * 7).map((cell: CalendarCell) => ({
        key: cell.key,
        day: cell.date.getDate(),
        date: cell.date,
        outside: cell.outside,
        today: Boolean(today && sameDay(cell.date, today)),
        selected: Boolean(selectedDate && sameDay(cell.date, selectedDate)),
        active: sameDay(cell.date, focusDate),
        inRange: inDragRange(cell.date),
      })),
    ),
  );

  const weekSegments = $derived<CalendarEventSegment[][]>(
    Array.from({ length: 6 }, (_, weekIndex) =>
      layout.segments.filter(
        (segment) =>
          segment.firstIndex >= weekIndex * 7 && segment.firstIndex < (weekIndex + 1) * 7,
      ),
    ),
  );

  const weekOverflow = $derived<number[][]>(
    Array.from({ length: 6 }, (_, weekIndex) =>
      layout.overflow.slice(weekIndex * 7, (weekIndex + 1) * 7),
    ),
  );

  function eventTimeOf(start: string): string {
    const match = /[T ](\d{1,2}):(\d{2})/.exec(start);
    return match ? `${match[1]!.padStart(2, '0')}:${match[2]}` : '';
  }

  const weekdays = $derived(weekdayLabels(locale));
  const title = $derived(
    locale === 'zh-cn'
      ? `${viewDate.getFullYear()}年${viewDate.getMonth() + 1}月`
      : formatDateValue(startOfMonth(viewDate), 'MMMM YYYY', locale),
  );
</script>

<div
  {...rest}
  bind:this={rootEl}
  data-part="root"
  class={rootClass}
  role="group"
  aria-label={ariaLabel ?? text.ariaLabel}
  aria-labelledby={ariaLabelledby}
  data-dragging={drag ? '' : undefined}
  onkeydown={handleKeyDown}
  onpointerup={endDrag}
  onpointerleave={endDrag}
>
  <div data-part="header" class="animal-calendar__header">
    <div data-part="nav" class="animal-calendar__nav">
      <button
        type="button"
        data-part="prevYear"
        class="animal-calendar__prev-year"
        aria-label={text.prevYear}
        onclick={() => changePanel(addMonths(viewDate, -12))}
      >
        <ChevronLeftIcon size={14} />
      </button>
      <button
        type="button"
        data-part="prev"
        class="animal-calendar__prev"
        aria-label={text.prevMonth}
        onclick={() => changePanel(addMonths(viewDate, -1))}
      >
        <ChevronLeftIcon size={16} />
      </button>
    </div>

    <div data-part="title" class="animal-calendar__title">
      <CalendarIcon data-part="icon" class="animal-calendar__icon" size={16} /><span>{title}</span>
    </div>

    <div data-part="nav" class="animal-calendar__nav">
      <button type="button" data-part="today" class="animal-calendar__today" onclick={handleToday}>
        {text.today}
      </button>
      <button
        type="button"
        data-part="next"
        class="animal-calendar__next"
        aria-label={text.nextMonth}
        onclick={() => changePanel(addMonths(viewDate, 1))}
      >
        <ChevronRightIcon size={16} />
      </button>
      <button
        type="button"
        data-part="nextYear"
        class="animal-calendar__next-year"
        aria-label={text.nextYear}
        onclick={() => changePanel(addMonths(viewDate, 12))}
      >
        <ChevronRightIcon size={14} />
      </button>
    </div>
  </div>

  <div data-part="weekRow" class="animal-calendar__week-row">
    {#each weekdays as label (label)}
      <div data-part="weekCell" class="animal-calendar__week-cell">{label}</div>
    {/each}
  </div>

  <div data-part="grid" class="animal-calendar__grid" role="grid">
    {#each cellRows as cells, weekIndex (weekIndex)}
      <div data-part="week" class="animal-calendar__week" role="row">
        {#each cells as cell (cell.key)}
          <button
            type="button"
            data-part="cell"
            class="animal-calendar__cell"
            role="gridcell"
            tabindex={cell.active ? 0 : -1}
            aria-selected={cell.selected}
            aria-label={formatDayLabel(cell.date, locale)}
            data-outside={cell.outside ? '' : undefined}
            data-today={cell.today ? '' : undefined}
            data-selected={cell.selected ? '' : undefined}
            data-active={cell.active ? '' : undefined}
            data-in-range={cell.inRange ? '' : undefined}
            onclick={() => {
              focusDate = cell.date;
              pick(cell.date);
            }}
            onpointerdown={(event) => handlePointerDown(cell.date, event)}
            onpointerenter={() => handlePointerEnter(cell.date)}
          >
            <span data-part="dayNumber" class="animal-calendar__day-number">{cell.day}</span>
          </button>
        {/each}

        <div data-part="events" class="animal-calendar__events">
          {#each weekSegments[weekIndex] ?? [] as segment (`${segment.eventIndex}-${segment.firstIndex}`)}
            {@const event = segmentEvent(segment)}
            <div
              data-part="event"
              class={cx(
                'animal-calendar__event',
                event?.color && `animal-calendar__event--${event.color}`,
              )}
              data-continues-from={segment.continuesFrom ? '' : undefined}
              data-continues-to={segment.continuesTo ? '' : undefined}
              data-preview={isPreview(segment) ? '' : undefined}
              style="--calendar-column: {segment.column}; --calendar-span: {segment.span}; --calendar-row: {segment.row}"
              title={typeof segmentEvent(segment)?.title === 'string'
                ? (segmentEvent(segment)?.title as string)
                : undefined}
            >
              {#if !isPreview(segment) && showEventTime && !segment.continuesFrom}
                <span data-part="eventTime" class="animal-calendar__event-time">
                  {eventTimeOf(segmentEvent(segment)?.start ?? '')}
                </span>
              {/if}
              {#if !isPreview(segment)}
                <span data-part="eventTitle" class="animal-calendar__event-title">
                  {#if typeof event?.title === 'string'}
                    {event.title}
                  {:else if typeof event?.title === 'function'}
                    {@render event.title()}
                  {/if}
                </span>
              {/if}
            </div>
          {/each}

          {#each weekOverflow[weekIndex] ?? [] as count, offset (offset)}
            {#if count > 0}
              <span
                data-part="overflow"
                class="animal-calendar__overflow"
                style="--calendar-column: {offset}"
                aria-label={text.overflow.replace('{count}', String(count))}
              >
                {`+${count}`}
              </span>
            {/if}
          {/each}
        </div>
      </div>
    {/each}
  </div>
</div>

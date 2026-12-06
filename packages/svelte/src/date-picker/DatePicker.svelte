<script lang="ts">
  import {
    addDays,
    addMonths,
    addYears,
    advanceRangeClick,
    computeTimePanelPlacement,
    createDate,
    formatDateValue,
  formatDayLabel,
    isControlled,
    monthLabels,
    monthMatrix,
    parseDateValue,
    resolveRangeCell,
    sameDay,
    sameMonth,
    startOfMonth,
    toDayValue,
    toMonthValue,
    weekdayLabels,
    yearGrid,
    type DateRange,
    type TimeLocale,
    type TimePanelPlacement,
  } from '@animal-island/core';
  import { untrack } from 'svelte';

  import { cx } from '../internal/attrs.js';
  import { scopedMessages, useLocale } from '../internal/environment.js';
  import type { DatePickerProps, DatePickerValue } from './types.js';

  let {
    value,
    defaultValue = null,
    onChange,
    range = false,
    picker = 'date',
    placeholder,
    disabled = false,
    allowClear = false,
    size = 'middle',
    status,
    format,
    disabledDate,
    open: openProp,
    onOpenChange,
    showToday = true,
    locale: localeProp,
    messages,
    ariaLabel,
    ariaLabelledby,
    className,
    class: klass,
    ...rest
  }: DatePickerProps = $props();

  type PanelMode = 'date' | 'month' | 'year';

  const PANEL_WIDTH = 300;
  const PANEL_WIDTH_RANGE = 620;
  const PANEL_HEIGHT = 340;

  // locale 优先取显式 prop，其次 LocaleProvider 的 locale，缺省 zh-cn（与母版一致）。
  // useLocale() 必须在初始化期间调用一次，不能放进派生表达式。
  const localeCtx = useLocale();
  const locale = $derived<TimeLocale>(
    localeProp ?? (localeCtx.locale === 'en' ? 'en' : 'zh-cn'),
  );
  const text = $derived(scopedMessages('date-picker', messages, localeCtx));

  function toRange(input: DatePickerValue): DateRange | null {
    if (!Array.isArray(input)) return null;
    const start = parseDateValue(input[0]);
    const end = parseDateValue(input[1]);
    return start && end ? { start, end } : null;
  }

  function initialView(input: DatePickerValue): Date {
    if (range) {
      const parsed = toRange(input);
      return startOfMonth(parsed?.start ?? new Date());
    }
    return startOfMonth(
      parseDateValue(typeof input === 'string' ? input : null, { monthOnly: picker === 'month' }) ??
        new Date(),
    );
  }

  const rawId = $props.id();
  const instanceId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const panelId = `animal-date-picker-${instanceId}-panel`;

  // svelte-ignore state_referenced_locally
  let innerValue = $state<DatePickerValue>(defaultValue);
  let innerOpen = $state(false);
  // svelte-ignore state_referenced_locally
  let viewDate = $state<Date>(initialView(defaultValue));
  // 初始层级只看一次 props；之后由打开逻辑按当前 picker 重置。
  // svelte-ignore state_referenced_locally
  let mode = $state<PanelMode>(picker === 'month' && !range ? 'month' : 'date');
  let pending = $state<Date | null>(null);
  let rangeStart = $state<Date | null>(null);
  let rangeEnd = $state<Date | null>(null);
  let hover = $state<Date | null>(null);
  // svelte-ignore state_referenced_locally
  let focusDate = $state<Date>(initialView(defaultValue));
  let placement = $state<TimePanelPlacement>({ side: 'below', align: 'start' });
  let today = $state<Date | null>(null);

  $effect(() => {
    today = new Date();
  });

  let rootEl = $state<HTMLDivElement | null>(null);
  let triggerEl = $state<HTMLDivElement | null>(null);

  const controlled = $derived(isControlled(value));
  const currentValue = $derived<DatePickerValue>(controlled ? (value ?? null) : innerValue);
  const open = $derived(openProp !== undefined ? openProp : innerOpen);
  const displayFormat = $derived(
    format ?? (picker === 'month' && !range ? 'YYYY-MM' : 'YYYY-MM-DD'),
  );

  const selectedSingle = $derived(
    range
      ? null
      : parseDateValue(typeof currentValue === 'string' ? currentValue : null, {
          monthOnly: picker === 'month',
        }),
  );
  const selectedRange = $derived(range ? toRange(currentValue) : null);

  const rootClass = $derived(
    cx(
      'animal-date-picker',
      `animal-date-picker--${size}`,
      range && 'animal-date-picker--range',
      status && `animal-date-picker--${status}`,
      className,
      klass,
    ),
  );

  function setOpen(next: boolean) {
    if (openProp === undefined) innerOpen = next;
    onOpenChange?.(next);
  }

  const isCellDisabled = (date: Date) => disabledDate?.(date) === true;

  // 打开时：重置视图到当前值、算面板方向、清空进行中的选择。
  $effect(() => {
    if (!open) return;

    const current = untrack(() => currentValue);
    const base = range
      ? (toRange(current)?.start ?? new Date())
      : (parseDateValue(typeof current === 'string' ? current : null, {
          monthOnly: picker === 'month',
        }) ?? new Date());
    viewDate = startOfMonth(base);
    focusDate = base;
    mode = picker === 'month' && !range ? 'month' : 'date';
    pending = null;
    rangeStart = null;
    rangeEnd = null;
    hover = null;

    if (rootEl) {
      placement = computeTimePanelPlacement({
        trigger: rootEl.getBoundingClientRect(),
        viewport: { width: window.innerWidth, height: window.innerHeight },
        panelWidth: range ? PANEL_WIDTH_RANGE : PANEL_WIDTH,
        panelHeight: PANEL_HEIGHT,
      });
    }
  });

  function handlePointerDown(event: MouseEvent) {
    if (rootEl && !rootEl.contains(event.target as Node)) setOpen(false);
  }

  $effect(() => {
    if (!open) return;
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  });

  function pickDate(date: Date) {
    if (isCellDisabled(date)) return;
    focusDate = date;
    if (!sameMonth(date, viewDate) && mode === 'date') viewDate = startOfMonth(date);

    if (!range) {
      pending = date;
      return;
    }
    const next = advanceRangeClick({ rangeStart, rangeEnd }, date);
    rangeStart = next.rangeStart;
    rangeEnd = next.rangeEnd;
  }

  function confirm() {
    if (!range) {
      if (pending) {
        const next = picker === 'month' ? toMonthValue(pending) : toDayValue(pending);
        if (!controlled) innerValue = next;
        onChange?.(next);
      }
      setOpen(false);
      triggerEl?.focus();
      return;
    }
    if (rangeStart && rangeEnd) {
      const next: [string, string] = [toDayValue(rangeStart), toDayValue(rangeEnd)];
      if (!controlled) innerValue = next;
      onChange?.(next);
    }
    setOpen(false);
    triggerEl?.focus();
  }

  function handleToday() {
    const now = today ?? new Date();
    viewDate = startOfMonth(now);
    focusDate = now;
    if (mode !== 'year') mode = picker === 'month' && !range ? 'month' : 'date';
    if (!range) pending = now;
  }

  function handleClear(event: MouseEvent) {
    event.stopPropagation();
    if (!controlled) innerValue = null;
    onChange?.(null);
    triggerEl?.focus();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (disabled) return;

    if (!open) {
      if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      triggerEl?.focus();
      return;
    }

    const step: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    const dayDelta = step[event.key];

    if (dayDelta !== undefined) {
      event.preventDefault();
      if (mode === 'date') {
        const next = addDays(focusDate, dayDelta);
        focusDate = next;
        if (!sameMonth(next, viewDate)) viewDate = startOfMonth(next);
      } else if (mode === 'month') {
        const next = addMonths(focusDate, dayDelta > 0 ? 1 : -1);
        focusDate = next;
        viewDate = startOfMonth(next);
      } else {
        const next = addYears(focusDate, dayDelta > 0 ? 1 : -1);
        focusDate = next;
        viewDate = startOfMonth(next);
      }
      return;
    }

    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      const delta = event.key === 'PageUp' ? -1 : 1;
      if (mode === 'date') {
        const next = addMonths(focusDate, delta);
        focusDate = next;
        viewDate = startOfMonth(next);
      } else if (mode === 'month') {
        const next = addYears(focusDate, delta);
        focusDate = next;
        viewDate = startOfMonth(next);
      } else {
        const next = addYears(focusDate, delta * 12);
        focusDate = next;
        viewDate = startOfMonth(next);
      }
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (event.target === triggerEl) {
        confirm();
      } else if (mode === 'date') {
        pickDate(focusDate);
      } else if (mode === 'month') {
        viewDate = startOfMonth(focusDate);
        mode = 'date';
      } else {
        mode = 'month';
      }
    }
  }

  const display = $derived.by(() => {
    if (range) {
      const start = rangeStart ?? selectedRange?.start ?? null;
      const end = rangeEnd ?? selectedRange?.end ?? null;
      if (start && end) {
        return `${formatDateValue(start, displayFormat, locale)} ${text.separator} ${formatDateValue(end, displayFormat, locale)}`;
      }
      if (start) return formatDateValue(start, displayFormat, locale);
      return placeholder ?? text.placeholderRange;
    }
    const active = pending ?? selectedSingle;
    if (active) return formatDateValue(active, displayFormat, locale);
    return placeholder ?? (picker === 'month' ? text.placeholderMonth : text.placeholder);
  });

  const hasValue = $derived(
    range ? Boolean(rangeStart || selectedRange) : Boolean(selectedSingle || pending),
  );

  const monthTitle = $derived(
    locale === 'zh-cn'
      ? `${viewDate.getFullYear()}年${viewDate.getMonth() + 1}月`
      : `${monthLabels(locale)[viewDate.getMonth()]} ${viewDate.getFullYear()}`,
  );

  const shownMonths = $derived(range ? [viewDate, addMonths(viewDate, 1)] : [viewDate]);

  interface CellView {
    key: string;
    day: number;
    date: Date;
    outside: boolean;
    today: boolean;
    selected: boolean;
    rangeStart: boolean;
    rangeEnd: boolean;
    inRange: boolean;
    active: boolean;
    disabled: boolean;
    label: string;
  }

  const grids = $derived<CellView[][]>(
    shownMonths.map((month) =>
      monthMatrix(month).map((cell) => {
        const rangeState = range
          ? resolveRangeCell(
              cell.date,
              { rangeStart, rangeEnd, hover },
              selectedRange,
            )
          : { isStart: false, isEnd: false, inRange: false };
        return {
          key: cell.key,
          day: cell.date.getDate(),
          date: cell.date,
          outside: cell.outside,
          today: Boolean(today && sameDay(cell.date, today)),
          selected: range
            ? false
            : sameDay(cell.date, pending ?? selectedSingle ?? new Date(0)),
          rangeStart: rangeState.isStart,
          rangeEnd: rangeState.isEnd,
          inRange: rangeState.inRange,
          active: sameDay(cell.date, focusDate),
          disabled: isCellDisabled(cell.date),
          label: formatDayLabel(cell.date, locale),
        };
      }),
    ),
  );

  const weekdays = $derived(weekdayLabels(locale));
  const monthCells = $derived(monthLabels(locale));
  const years = $derived(yearGrid(viewDate));
</script>

<div
  {...rest}
  bind:this={rootEl}
  data-part="root"
  class={rootClass}
  data-state={open ? 'open' : 'closed'}
  data-disabled={disabled ? '' : undefined}
  onkeydown={handleKeyDown}
>
  <!-- 键盘由 root 的 keydown 统一处理，静态分析看不到这条链路。 -->
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <div
    bind:this={triggerEl}
    data-part="trigger"
    class="animal-date-picker__trigger"
    role="combobox"
    aria-expanded={open}
    aria-haspopup="dialog"
    aria-controls={open ? panelId : undefined}
    aria-disabled={disabled || undefined}
    aria-label={ariaLabel}
    aria-labelledby={ariaLabelledby}
    tabindex={disabled ? -1 : 0}
    onclick={() => {
      if (!disabled) setOpen(!open);
    }}
  >
    <span
      data-part="value"
      class="animal-date-picker__value"
      data-placeholder={hasValue ? undefined : ''}
    >
      {display}
    </span>

    {#if allowClear && hasValue && !disabled}
      <button
        type="button"
        data-part="clear"
        class="animal-date-picker__clear"
        aria-label={text.clearAria}
        onclick={handleClear}
        onmousedown={(event) => event.preventDefault()}
      >
        ×
      </button>
    {/if}

    <span data-part="icon" class="animal-date-picker__icon" aria-hidden="true">
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <rect x="1.8" y="2.8" width="10.4" height="9.4" rx="2" stroke="currentColor" stroke-width="1.4" />
        <path d="M1.8 5.8h10.4M4.6 1.6v2.4M9.4 1.6v2.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
      </svg>
    </span>
  </div>

  {#if open}
    <div
      id={panelId}
      data-part="panel"
      class="animal-date-picker__panel"
      data-side={placement.side}
      data-align={placement.align}
      role="dialog"
      tabindex="-1"
      aria-label={text.panelAria}
      onmouseleave={() => {
        hover = null;
      }}
    >
      <div data-part="header" class="animal-date-picker__header">
        <button
          type="button"
          data-part="prev"
          class="animal-date-picker__prev"
          aria-label={mode === 'year' ? text.prevYear : text.prevMonth}
          disabled={mode === 'year'}
          onclick={() => {
            if (mode === 'date') viewDate = addMonths(viewDate, -1);
          }}
          onmousedown={(event) => event.preventDefault()}
        >
          ‹
        </button>
        <div data-part="nav" class="animal-date-picker__nav">
          {#if mode === 'date'}
            <button
              type="button"
              data-part="title"
              class="animal-date-picker__title"
              disabled={range}
              onclick={() => {
                if (!range) mode = 'month';
              }}
              onmousedown={(event) => event.preventDefault()}
            >
              {monthTitle}
            </button>
          {/if}
          {#if mode === 'month'}
            <button
              type="button"
              data-part="title"
              class="animal-date-picker__title"
              onclick={() => {
                mode = 'year';
              }}
              onmousedown={(event) => event.preventDefault()}
            >
              {viewDate.getFullYear()}
            </button>
          {/if}
          {#if mode === 'year'}
            <span
              data-part="title"
              class="animal-date-picker__title animal-date-picker__title--static"
            >
              {years[0]} – {years[11]}
            </span>
          {/if}
        </div>
        <button
          type="button"
          data-part="next"
          class="animal-date-picker__next"
          aria-label={mode === 'year' ? text.nextYear : text.nextMonth}
          disabled={mode === 'year'}
          onclick={() => {
            if (mode === 'date') viewDate = addMonths(viewDate, 1);
          }}
          onmousedown={(event) => event.preventDefault()}
        >
          ›
        </button>
      </div>

      <div data-part="bodies" class="animal-date-picker__bodies">
        {#each shownMonths as month, index (index)}
          <div data-part="body" class="animal-date-picker__body">
            {#if mode === 'date'}
              <div data-part="weekRow" class="animal-date-picker__week-row">
                {#each weekdays as label (label)}
                  <div data-part="weekCell" class="animal-date-picker__week-cell">{label}</div>
                {/each}
              </div>
              <div data-part="grid" class="animal-date-picker__grid" role="grid">
                {#each grids[index] ?? [] as cell (cell.key)}
                  <button
                    type="button"
                    data-part="cell"
                    class="animal-date-picker__cell"
                    role="gridcell"
                    tabindex={cell.active ? 0 : -1}
                    aria-selected={cell.selected || cell.rangeStart || cell.rangeEnd}
                    aria-disabled={cell.disabled || undefined}
                    aria-label={cell.label}
                    data-outside={cell.outside ? '' : undefined}
                    data-today={cell.today ? '' : undefined}
                    data-selected={cell.selected ? '' : undefined}
                    data-range-start={cell.rangeStart ? '' : undefined}
                    data-range-end={cell.rangeEnd ? '' : undefined}
                    data-in-range={cell.inRange ? '' : undefined}
                    data-active={cell.active ? '' : undefined}
                    data-disabled={cell.disabled ? '' : undefined}
                    onclick={() => pickDate(cell.date)}
                    onmouseenter={() => {
                      if (range && rangeStart && !rangeEnd && sameMonth(cell.date, month)) {
                        hover = cell.date;
                      }
                    }}
                  >
                    {cell.day}
                  </button>
                {/each}
              </div>
            {/if}

            {#if mode === 'month'}
              <div
                data-part="grid"
                class="animal-date-picker__grid animal-date-picker__grid--panel"
              >
                {#each monthCells as label, monthIndex (label)}
                  <button
                    type="button"
                    data-part="panelCell"
                    class="animal-date-picker__panel-cell"
                    data-selected={monthIndex === viewDate.getMonth() && sameMonth(viewDate, month)
                      ? ''
                      : undefined}
                    onclick={() => {
                      viewDate = createDate(month.getFullYear(), monthIndex, 1);
                      focusDate = createDate(month.getFullYear(), monthIndex, 1);
                      mode = 'date';
                    }}
                    onmousedown={(event) => event.preventDefault()}
                  >
                    {label}
                  </button>
                {/each}
              </div>
            {/if}

            {#if mode === 'year'}
              <div
                data-part="grid"
                class="animal-date-picker__grid animal-date-picker__grid--panel"
              >
                {#each years as year (year)}
                  <button
                    type="button"
                    data-part="panelCell"
                    class="animal-date-picker__panel-cell"
                    data-selected={year === viewDate.getFullYear() ? '' : undefined}
                    onclick={() => {
                      viewDate = createDate(year, viewDate.getMonth(), 1);
                      focusDate = createDate(year, viewDate.getMonth(), 1);
                      mode = 'month';
                    }}
                    onmousedown={(event) => event.preventDefault()}
                  >
                    {year}
                  </button>
                {/each}
              </div>
            {/if}
          </div>
        {/each}
      </div>

      <div data-part="footer" class="animal-date-picker__footer">
        {#if showToday}
          <button
            type="button"
            data-part="today"
            class="animal-date-picker__today"
            onclick={handleToday}
            onmousedown={(event) => event.preventDefault()}
          >
            {text.today}
          </button>
        {/if}
        <button
          type="button"
          data-part="confirm"
          class="animal-date-picker__confirm"
          onclick={confirm}
          onmousedown={(event) => event.preventDefault()}
        >
          {text.confirm}
        </button>
      </div>
    </div>
  {/if}
</div>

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
  type CalendarCell,
  type DateRange,
  type TimeLocale,
  type TimePanelPlacement,
} from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import {
  For,
  Show,
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  omit,
} from 'solid-js';
import type { JSX } from '@solidjs/web';

import { useScopedMessages } from '../internal/environment.js';

/** Solid 包没有共享的 cx：类名过滤假值后拼起来。 */
const cls = (...values: (string | false | undefined | null)[]) =>
  values.filter(Boolean).join(' ');

export type DatePickerSize = 'small' | 'middle' | 'large';
export type DatePickerStatus = 'error' | 'warning';
export type DatePickerValue = string | [string, string] | null;

type PanelMode = 'date' | 'month' | 'year';

export interface DatePickerProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'onChange' | 'defaultValue'> {
  /** 当前值：日期 `YYYY-MM-DD`，月份 `YYYY-MM`，范围 `[开始, 结束]`；清空为 null */
  value?: DatePickerValue;
  /** 非受控的初始值 */
  defaultValue?: DatePickerValue;
  /** 值变化回调；清空收到 null */
  onChange?: (value: DatePickerValue) => void;
  /** 范围模式：双月面板 */
  range?: boolean;
  /** 选择粒度 */
  picker?: 'date' | 'month';
  /** 未选中时的提示文案 */
  placeholder?: string;
  /** 禁用全部交互 */
  disabled?: boolean;
  /** 有值时显示清除按钮 */
  allowClear?: boolean;
  /** 触发区高度与字号 */
  size?: DatePickerSize;
  /** 校验状态 */
  status?: DatePickerStatus;
  /** 展示格式；缺省按 picker 决定 */
  format?: string;
  /** 禁用某日 */
  disabledDate?: (date: Date) => boolean;
  /** 展开状态（受控） */
  open?: boolean;
  /** 展开状态变化 */
  onOpenChange?: (open: boolean) => void;
  /** 面板底部显示「今天」 */
  showToday?: boolean;
  /** 星期与年月标签的语言 */
  locale?: TimeLocale;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['date-picker']>;
  /** 无可见 label 时的无障碍名 */
  ariaLabel?: string;
  /** 关联外部可见 label 的 id */
  ariaLabelledby?: string;
  class?: string;
}

const PANEL_WIDTH = 300;
const PANEL_WIDTH_RANGE = 620;
const PANEL_HEIGHT = 340;

/** 范围值 → { start, end }；任一端非法或不是数组时返回 null。 */
function toRange(value: DatePickerValue): DateRange | null {
  if (!Array.isArray(value)) return null;
  const start = parseDateValue(value[0]);
  const end = parseDateValue(value[1]);
  return start && end ? { start, end } : null;
}

/**
 * DatePicker —— L2（tools/contracts/contracts/date-picker.ts）。
 *
 * 不解构 props（保持响应性）；日期数学全部来自 core 的 `calendar.ts`。
 */
export function DatePicker(props: DatePickerProps): JSX.Element {
  const rest = omit(
    props,
    'value',
    'defaultValue',
    'onChange',
    'range',
    'picker',
    'placeholder',
    'disabled',
    'allowClear',
    'size',
    'status',
    'format',
    'disabledDate',
    'open',
    'onOpenChange',
    'showToday',
    'locale',
    'messages',
    'ariaLabel',
    'ariaLabelledby',
    'class',
  );

  const text = useScopedMessages('date-picker', () => props.messages);
  const locale = () => props.locale ?? 'zh-cn';
  const range = () => props.range ?? false;
  const picker = () => props.picker ?? 'date';

  const [innerValue, setInnerValue] = createSignal<DatePickerValue>(props.defaultValue ?? null);
  const [innerOpen, setInnerOpen] = createSignal(false);
  const [viewDate, setViewDate] = createSignal<Date>(
    initialView(props.defaultValue ?? null, range(), picker()),
  );
  const [mode, setMode] = createSignal<PanelMode>(
    picker() === 'month' && !range() ? 'month' : 'date',
  );
  const [pending, setPending] = createSignal<Date | null>(null);
  const [rangeStart, setRangeStart] = createSignal<Date | null>(null);
  const [rangeEnd, setRangeEnd] = createSignal<Date | null>(null);
  const [hover, setHover] = createSignal<Date | null>(null);
  const [focusDate, setFocusDate] = createSignal<Date>(
    initialView(props.defaultValue ?? null, range(), picker()),
  );
  const [placement, setPlacement] = createSignal<TimePanelPlacement>({
    side: 'below',
    align: 'start',
  });
  // 「今天」在渲染期读取会让 SSR 与客户端首帧不一致；挂载后再取。
  const [today, setToday] = createSignal<Date | null>(null);
  // 挂载后再取「今天」：服务端与客户端首帧必须一致。Solid 2 的 effect 是
  // `createEffect(source, effect)` 两参数形式。
  createEffect(
    () => null,
    () => {
      setToday(new Date());
    },
  );

  let rootEl: HTMLDivElement | undefined;
  let triggerEl: HTMLDivElement | undefined;

  const controlled = () => isControlled(props.value);
  const currentValue = (): DatePickerValue =>
    controlled() ? (props.value ?? null) : innerValue();
  const open = () => (props.open !== undefined ? props.open : innerOpen());
  const displayFormat = () =>
    props.format ?? (picker() === 'month' && !range() ? 'YYYY-MM' : 'YYYY-MM-DD');

  // §5.8：ID 必须由框架原生机制生成，禁止 Math.random()（SSR 与客户端会不一致）。
  const panelId = `animal-date-picker-${createUniqueId()}-panel`;

  const currentString = () => {
    const value = currentValue();
    return typeof value === 'string' ? value : null;
  };

  const selectedSingle = () =>
    range() ? null : parseDateValue(currentString(), { monthOnly: picker() === 'month' });
  const selectedRange = () => (range() ? toRange(currentValue()) : null);

  const setOpen = (next: boolean) => {
    if (props.open === undefined) setInnerOpen(next);
    props.onOpenChange?.(next);
  };

  const isCellDisabled = (date: Date) => props.disabledDate?.(date) === true;

  // 打开时：重置视图到当前值、算面板方向、清空进行中的选择。
  const prepareOpen = () => {
    const current = currentValue();
    const base = range()
      ? (toRange(current)?.start ?? new Date())
      : (parseDateValue(typeof current === 'string' ? current : null, {
          monthOnly: picker() === 'month',
        }) ?? new Date());
    setViewDate(startOfMonth(base));
    setFocusDate(base);
    setMode(picker() === 'month' && !range() ? 'month' : 'date');
    setPending(null);
    setRangeStart(null);
    setRangeEnd(null);
    setHover(null);

    if (rootEl) {
      setPlacement(
        computeTimePanelPlacement({
          trigger: rootEl.getBoundingClientRect(),
          viewport: { width: window.innerWidth, height: window.innerHeight },
          panelWidth: range() ? PANEL_WIDTH_RANGE : PANEL_WIDTH,
          panelHeight: PANEL_HEIGHT,
        }),
      );
    }
  };

  const pickDate = (date: Date) => {
    if (isCellDisabled(date)) return;
    setFocusDate(date);
    if (!sameMonth(date, viewDate()) && mode() === 'date') setViewDate(startOfMonth(date));

    if (!range()) {
      setPending(date);
      return;
    }
    const next = advanceRangeClick({ rangeStart: rangeStart(), rangeEnd: rangeEnd() }, date);
    setRangeStart(next.rangeStart);
    setRangeEnd(next.rangeEnd);
  };

  const confirm = () => {
    if (!range()) {
      const choice = pending();
      if (choice) {
        const next = picker() === 'month' ? toMonthValue(choice) : toDayValue(choice);
        if (!controlled()) setInnerValue(next);
        props.onChange?.(next);
      }
      setOpen(false);
      triggerEl?.focus();
      return;
    }
    const start = rangeStart();
    const end = rangeEnd();
    if (start && end) {
      const next: [string, string] = [toDayValue(start), toDayValue(end)];
      if (!controlled()) setInnerValue(next);
      props.onChange?.(next);
    }
    setOpen(false);
    triggerEl?.focus();
  };

  const handleToday = () => {
    const now = today() ?? new Date();
    setViewDate(startOfMonth(now));
    setFocusDate(now);
    if (mode() !== 'year') setMode(picker() === 'month' && !range() ? 'month' : 'date');
    if (!range()) setPending(now);
  };

  const handleClear = (event: MouseEvent) => {
    event.stopPropagation();
    if (!controlled()) setInnerValue(null);
    props.onChange?.(null);
    triggerEl?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (props.disabled) return;

    if (!open()) {
      if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) {
        event.preventDefault();
        setOpen(true);
        prepareOpen();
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
      if (mode() === 'date') {
        const next = addDays(focusDate(), dayDelta);
        setFocusDate(next);
        if (!sameMonth(next, viewDate())) setViewDate(startOfMonth(next));
      } else if (mode() === 'month') {
        const next = addMonths(focusDate(), dayDelta > 0 ? 1 : -1);
        setFocusDate(next);
        setViewDate(startOfMonth(next));
      } else {
        const next = addYears(focusDate(), dayDelta > 0 ? 1 : -1);
        setFocusDate(next);
        setViewDate(startOfMonth(next));
      }
      return;
    }

    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      const delta = event.key === 'PageUp' ? -1 : 1;
      const unit = mode() === 'date' ? 1 : mode() === 'month' ? 12 : 144;
      const next = addMonths(focusDate(), delta * unit);
      setFocusDate(next);
      setViewDate(startOfMonth(next));
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (event.target === triggerEl) {
        confirm();
      } else if (mode() === 'date') {
        pickDate(focusDate());
      } else if (mode() === 'month') {
        setViewDate(startOfMonth(focusDate()));
        setMode('date');
      } else {
        setMode('month');
      }
    }
  };

  const display = createMemo(() => {
    if (range()) {
      const start = rangeStart() ?? selectedRange()?.start ?? null;
      const end = rangeEnd() ?? selectedRange()?.end ?? null;
      if (start && end) {
        return `${formatDateValue(start, displayFormat(), locale())} ${text().separator} ${formatDateValue(end, displayFormat(), locale())}`;
      }
      if (start) return formatDateValue(start, displayFormat(), locale());
      return props.placeholder ?? text().placeholderRange;
    }
    const active = pending() ?? selectedSingle();
    if (active) return formatDateValue(active, displayFormat(), locale());
    return (
      props.placeholder ?? (picker() === 'month' ? text().placeholderMonth : text().placeholder)
    );
  });

  const hasValue = () =>
    range() ? Boolean(rangeStart() || selectedRange()) : Boolean(selectedSingle() || pending());

  const monthTitle = () =>
    locale() === 'zh-cn'
      ? `${viewDate().getFullYear()}年${viewDate().getMonth() + 1}月`
      : `${monthLabels(locale())[viewDate().getMonth()]} ${viewDate().getFullYear()}`;

  const shownMonths = () =>
    range() ? [viewDate(), addMonths(viewDate(), 1)] : [viewDate()];

  const rootClass = () =>
    cls(
      'animal-date-picker',
      `animal-date-picker--${props.size ?? 'middle'}`,
      range() && 'animal-date-picker--range',
      props.status && `animal-date-picker--${props.status}`,
      props.class,
    );

  /**
   * 每月 42 格。这里只放静态数据，选中 / 范围 / 光标等状态一律在模板里按需计算 ——
   * 塞进 memo 会让每次 hover 预览都重建整张网格，鼠标下的格子被替换，pointerenter 会断。
   */
  const grids = createMemo<CalendarCell[][]>(() =>
    shownMonths().map((month) => monthMatrix(month)),
  );

  const cellRangeState = (date: Date) =>
    range()
      ? resolveRangeCell(
          date,
          { rangeStart: rangeStart(), rangeEnd: rangeEnd(), hover: hover() },
          selectedRange(),
        )
      : { isStart: false, isEnd: false, inRange: false };

  const isCellSelected = (date: Date) =>
    range() ? false : sameDay(date, pending() ?? selectedSingle() ?? new Date(0));

  return (
    <div
      {...rest}
      ref={rootEl}
      data-part="root"
      class={rootClass()}
      data-state={open() ? 'open' : 'closed'}
      data-disabled={props.disabled ? '' : undefined}
      onKeyDown={handleKeyDown}
      onMouseDown={(event) => {
        if (!open()) return;
        if (rootEl && !rootEl.contains(event.target as Node)) setOpen(false);
      }}
    >
      <div
        ref={triggerEl}
        data-part="trigger"
        class="animal-date-picker__trigger"
        role="combobox"
        aria-expanded={open() ? 'true' : 'false'}
        aria-haspopup="dialog"
        aria-controls={open() ? panelId : undefined}
        aria-disabled={props.disabled ? 'true' : undefined}
        aria-label={props.ariaLabel}
        aria-labelledby={props.ariaLabelledby}
        tabindex={props.disabled ? -1 : 0}
        onClick={() => {
          if (props.disabled) return;
          const next = !open();
          setOpen(next);
          if (next) prepareOpen();
        }}
      >
        <span
          data-part="value"
          class="animal-date-picker__value"
          data-placeholder={hasValue() ? undefined : ''}
        >
          {display()}
        </span>

        <Show when={props.allowClear && hasValue() && !props.disabled}>
          <button
            type="button"
            data-part="clear"
            class="animal-date-picker__clear"
            aria-label={text().clearAria}
            onClick={handleClear}
            onMouseDown={(event) => event.preventDefault()}
          >
            ×
          </button>
        </Show>

        <span data-part="icon" class="animal-date-picker__icon" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <rect
              x="1.8"
              y="2.8"
              width="10.4"
              height="9.4"
              rx="2"
              stroke="currentColor"
              stroke-width="1.4"
            />
            <path
              d="M1.8 5.8h10.4M4.6 1.6v2.4M9.4 1.6v2.4"
              stroke="currentColor"
              stroke-width="1.4"
              stroke-linecap="round"
            />
          </svg>
        </span>
      </div>

      <Show when={open()}>
        <div
          id={panelId}
          data-part="panel"
          class="animal-date-picker__panel"
          data-side={placement().side}
          data-align={placement().align}
          role="dialog"
          tabindex="-1"
          aria-label={text().panelAria}
          onMouseLeave={() => setHover(null)}
        >
          <div data-part="header" class="animal-date-picker__header">
            <button
              type="button"
              data-part="prev"
              class="animal-date-picker__prev"
              aria-label={mode() === 'year' ? text().prevYear : text().prevMonth}
              disabled={mode() === 'year'}
              onClick={() => {
                if (mode() === 'date') setViewDate(addMonths(viewDate(), -1));
              }}
              onMouseDown={(event) => event.preventDefault()}
            >
              ‹
            </button>
            <div data-part="nav" class="animal-date-picker__nav">
              <Show when={mode() === 'date'}>
                <button
                  type="button"
                  data-part="title"
                  class="animal-date-picker__title"
                  disabled={range()}
                  onClick={() => {
                    if (!range()) setMode('month');
                  }}
                  onMouseDown={(event) => event.preventDefault()}
                >
                  {monthTitle()}
                </button>
              </Show>
              <Show when={mode() === 'month'}>
                <button
                  type="button"
                  data-part="title"
                  class="animal-date-picker__title"
                  onClick={() => setMode('year')}
                  onMouseDown={(event) => event.preventDefault()}
                >
                  {viewDate().getFullYear()}
                </button>
              </Show>
              <Show when={mode() === 'year'}>
                <span
                  data-part="title"
                  class="animal-date-picker__title animal-date-picker__title--static"
                >
                  {yearGrid(viewDate())[0]} – {yearGrid(viewDate())[11]}
                </span>
              </Show>
            </div>
            <button
              type="button"
              data-part="next"
              class="animal-date-picker__next"
              aria-label={mode() === 'year' ? text().nextYear : text().nextMonth}
              disabled={mode() === 'year'}
              onClick={() => {
                if (mode() === 'date') setViewDate(addMonths(viewDate(), 1));
              }}
              onMouseDown={(event) => event.preventDefault()}
            >
              ›
            </button>
          </div>

          <div data-part="bodies" class="animal-date-picker__bodies">
            <For each={shownMonths()}>
              {(month, index) => (
                <div data-part="body" class="animal-date-picker__body">
                  <Show when={mode() === 'date'}>
                    <div data-part="weekRow" class="animal-date-picker__week-row">
                      <For each={weekdayLabels(locale())}>
                        {(label) => (
                          <div data-part="weekCell" class="animal-date-picker__week-cell">
                            {label}
                          </div>
                        )}
                      </For>
                    </div>
                    <div data-part="grid" class="animal-date-picker__grid" role="grid">
                      <For each={grids()[index()]}>
                        {(cell) => {
                          const date = cell.date;
                          const state = () => cellRangeState(date);
                          return (
                            <button
                              type="button"
                              data-part="cell"
                              class="animal-date-picker__cell"
                              role="gridcell"
                              tabindex={sameDay(date, focusDate()) ? 0 : -1}
                              aria-selected={
                                isCellSelected(date) || state().isStart || state().isEnd
                                  ? 'true'
                                  : 'false'
                              }
                              aria-disabled={isCellDisabled(date) ? 'true' : undefined}
                              aria-label={formatDayLabel(date, locale())}
                              data-outside={cell.outside ? '' : undefined}
                              data-today={
                                today() && sameDay(date, today()!) ? '' : undefined
                              }
                              data-selected={isCellSelected(date) ? '' : undefined}
                              data-range-start={state().isStart ? '' : undefined}
                              data-range-end={state().isEnd ? '' : undefined}
                              data-in-range={state().inRange ? '' : undefined}
                              data-active={sameDay(date, focusDate()) ? '' : undefined}
                              data-disabled={isCellDisabled(date) ? '' : undefined}
                              onClick={() => pickDate(date)}
                              onMouseEnter={() => {
                                if (range() && rangeStart() && !rangeEnd() && sameMonth(date, month)) {
                                  setHover(date);
                                }
                              }}
                            >
                              {date.getDate()}
                            </button>
                          );
                        }}
                      </For>
                    </div>
                  </Show>

                  <Show when={mode() === 'month'}>
                    <div
                      data-part="grid"
                      class="animal-date-picker__grid animal-date-picker__grid--panel"
                    >
                      <For each={monthLabels(locale())}>
                        {(label, monthIndex) => (
                          <button
                            type="button"
                            data-part="panelCell"
                            class="animal-date-picker__panel-cell"
                            data-selected={
                              monthIndex() === viewDate().getMonth() &&
                              sameMonth(viewDate(), month)
                                ? ''
                                : undefined
                            }
                            onClick={() => {
                              const next = createDate(month.getFullYear(), monthIndex(), 1);
                              setViewDate(next);
                              setFocusDate(next);
                              setMode('date');
                            }}
                            onMouseDown={(event) => event.preventDefault()}
                          >
                            {label}
                          </button>
                        )}
                      </For>
                    </div>
                  </Show>

                  <Show when={mode() === 'year'}>
                    <div
                      data-part="grid"
                      class="animal-date-picker__grid animal-date-picker__grid--panel"
                    >
                      <For each={yearGrid(viewDate())}>
                        {(year) => (
                          <button
                            type="button"
                            data-part="panelCell"
                            class="animal-date-picker__panel-cell"
                            data-selected={year === viewDate().getFullYear() ? '' : undefined}
                            onClick={() => {
                              const next = createDate(year, viewDate().getMonth(), 1);
                              setViewDate(next);
                              setFocusDate(next);
                              setMode('month');
                            }}
                            onMouseDown={(event) => event.preventDefault()}
                          >
                            {year}
                          </button>
                        )}
                      </For>
                    </div>
                  </Show>
                </div>
              )}
            </For>
          </div>

          <div data-part="footer" class="animal-date-picker__footer">
            <Show when={props.showToday ?? true}>
              <button
                type="button"
                data-part="today"
                class="animal-date-picker__today"
                onClick={handleToday}
                onMouseDown={(event) => event.preventDefault()}
              >
                {text().today}
              </button>
            </Show>
            <button
              type="button"
              data-part="confirm"
              class="animal-date-picker__confirm"
              onClick={confirm}
              onMouseDown={(event) => event.preventDefault()}
            >
              {text().confirm}
            </button>
          </div>
        </div>
      </Show>
    </div>
  );
}

/** 打开时的初始视图：优先当前值，其次今天。 */
function initialView(value: DatePickerValue, range: boolean, picker: 'date' | 'month'): Date {
  if (range) {
    const parsed = toRange(value);
    return startOfMonth(parsed?.start ?? new Date());
  }
  return startOfMonth(
    parseDateValue(typeof value === 'string' ? value : null, { monthOnly: picker === 'month' }) ??
      new Date(),
  );
}

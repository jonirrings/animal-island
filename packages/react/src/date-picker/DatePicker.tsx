'use client';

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
  type TimePanelPlacement,
  type TimeLocale,
} from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';

import { cx } from '../internal/attrs.js';
import { useScopedMessages } from '../internal/environment.js';

export type DatePickerSize = 'small' | 'middle' | 'large';
export type DatePickerStatus = 'error' | 'warning';
export type DatePickerValue = string | [string, string] | null;
/** 面板层级：日 → 月 → 年，点击标题逐级向上。 */
type PanelMode = 'date' | 'month' | 'year';

export interface DatePickerProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange' | 'defaultValue'> {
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
}

/** 面板的估计尺寸，只用于判断朝哪边展开。范围模式是双月宽度。 */
const PANEL_WIDTH = 300;
const PANEL_WIDTH_RANGE = 620;
const PANEL_HEIGHT = 340;

/**
 * DatePicker —— L2（tools/contracts/contracts/date-picker.ts）。
 *
 * 日期数学全部来自 `@animal-island/core` 的 `calendar.ts`（与 Calendar 共用）；
 * 这里只负责受控解析、面板层级切换与键盘光标。
 *
 * 点选只改待选值，点「确定」或按 Enter 才提交 —— 范围模式必须如此，
 * 否则第一次点击会先冒出一个半截范围。
 */
export function DatePicker({
  value,
  defaultValue,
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
  locale = 'zh-cn',
  messages,
  ariaLabel,
  ariaLabelledby,
  className,
  ...rest
}: DatePickerProps) {
  const text = useScopedMessages('date-picker', messages);

  const [innerValue, setInnerValue] = useState<DatePickerValue>(defaultValue ?? null);
  const [innerOpen, setInnerOpen] = useState(false);
  const [viewDate, setViewDate] = useState(() => initialView(defaultValue ?? null, range));
  const [mode, setMode] = useState<PanelMode>(picker === 'month' && !range ? 'month' : 'date');
  const [pending, setPending] = useState<Date | null>(null);
  const [rangeStart, setRangeStart] = useState<Date | null>(null);
  const [rangeEnd, setRangeEnd] = useState<Date | null>(null);
  const [hover, setHover] = useState<Date | null>(null);
  const [focusDate, setFocusDate] = useState<Date>(() => initialView(defaultValue ?? null, range));
  const [placement, setPlacement] = useState<TimePanelPlacement>({ side: 'below', align: 'start' });
  // 「今天」在渲染期读取会让 SSR 与客户端首帧不一致；挂载后再取。
  const [today, setToday] = useState<Date | null>(null);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const gridRefs = useRef<(HTMLDivElement | null)[]>([]);

  const controlled = isControlled(value);
  const currentValue: DatePickerValue = controlled ? (value ?? null) : innerValue;
  const open = openProp !== undefined ? openProp : innerOpen;
  const displayFormat = format ?? (picker === 'month' && !range ? 'YYYY-MM' : 'YYYY-MM-DD');

  const instanceId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const panelId = `animal-date-picker-${instanceId}-panel`;

  const selectedSingle = range
    ? null
    : parseDateValue(typeof currentValue === 'string' ? currentValue : null, {
        monthOnly: picker === 'month',
      });
  const selectedRange = range ? toRange(currentValue) : null;

  useEffect(() => setToday(new Date()), []);

  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setInnerOpen(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  // 打开时把视图重置到当前值（无值则今天），并清空进行中的选择。
  const currentValueRef = useRef(currentValue);
  useEffect(() => {
    currentValueRef.current = currentValue;
  }, [currentValue]);

  useEffect(() => {
    if (!open) return;
    const base = range
      ? (toRange(currentValueRef.current)?.start ?? new Date())
      : (parseDateValue(typeof currentValueRef.current === 'string' ? currentValueRef.current : null, {
          monthOnly: picker === 'month',
        }) ?? new Date());
    setViewDate(startOfMonth(base));
    setFocusDate(base);
    setMode(picker === 'month' && !range ? 'month' : 'date');
    setPending(null);
    setRangeStart(null);
    setRangeEnd(null);
    setHover(null);

    if (rootRef.current) {
      setPlacement(
        computeTimePanelPlacement({
          trigger: rootRef.current.getBoundingClientRect(),
          viewport: { width: window.innerWidth, height: window.innerHeight },
          panelWidth: range ? PANEL_WIDTH_RANGE : PANEL_WIDTH,
          panelHeight: PANEL_HEIGHT,
        }),
      );
    }
  }, [open, range, picker]);

  // 点外部关闭。
  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (event: MouseEvent | globalThis.MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current && !rootRef.current.contains(target)) setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [open, setOpen]);

  const isCellDisabled = (date: Date) => disabledDate?.(date) === true;
  const canPick = (date: Date) => !isCellDisabled(date);

  const shiftView = (months: number) => {
    setViewDate((previous) => addMonths(previous, months));
  };

  /** 点选：日期模式改待选值；范围模式推进到下一个端点。 */
  const pickDate = (date: Date) => {
    if (!canPick(date)) return;
    setFocusDate(date);
    if (!sameMonth(date, viewDate) && mode === 'date') setViewDate(startOfMonth(date));

    if (!range) {
      setPending(date);
      return;
    }
    const next = advanceRangeClick({ rangeStart, rangeEnd }, date);
    setRangeStart(next.rangeStart);
    setRangeEnd(next.rangeEnd);
  };

  const confirm = () => {
    if (!range) {
      if (pending) {
        const next = picker === 'month' ? toMonthValue(pending) : toDayValue(pending);
        if (!controlled) setInnerValue(next);
        onChange?.(next);
      }
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }
    if (rangeStart && rangeEnd) {
      const next: [string, string] = [toDayValue(rangeStart), toDayValue(rangeEnd)];
      if (!controlled) setInnerValue(next);
      onChange?.(next);
    }
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleToday = () => {
    const now = today ?? new Date();
    setViewDate(startOfMonth(now));
    setFocusDate(now);
    if (mode !== 'year') setMode(picker === 'month' && !range ? 'month' : 'date');
    if (!range) setPending(now);
  };

  const handleClear = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (!controlled) setInnerValue(null);
    onChange?.(null);
    triggerRef.current?.focus();
  };

  /** 键盘：光标在网格里移动，Enter 选中；标题上 Enter 进入上一层。 */
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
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
      triggerRef.current?.focus();
      return;
    }

    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as const;
    const dayDelta = step[event.key as keyof typeof step];

    if (dayDelta !== undefined) {
      event.preventDefault();
      if (mode === 'date') {
        const next = addDays(focusDate, dayDelta);
        setFocusDate(next);
        if (!sameMonth(next, viewDate)) setViewDate(startOfMonth(next));
      } else if (mode === 'month') {
        const next = addMonths(focusDate, dayDelta > 0 ? 1 : -1);
        setFocusDate(next);
        setViewDate(startOfMonth(next));
      } else {
        const next = addYears(focusDate, dayDelta > 0 ? 1 : -1);
        setFocusDate(next);
        setViewDate(startOfMonth(next));
      }
      return;
    }

    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      const delta = event.key === 'PageUp' ? -1 : 1;
      if (mode === 'date') {
        const next = addMonths(focusDate, delta);
        setFocusDate(next);
        setViewDate(startOfMonth(next));
      } else if (mode === 'month') {
        const next = addYears(focusDate, delta);
        setFocusDate(next);
        setViewDate(startOfMonth(next));
      } else {
        const next = addYears(focusDate, delta * 12);
        setFocusDate(next);
        setViewDate(startOfMonth(next));
      }
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (event.target === triggerRef.current) {
        confirm();
      } else if (mode === 'date') {
        pickDate(focusDate);
      } else if (mode === 'month') {
        setViewDate(startOfMonth(focusDate));
        setMode('date');
      } else {
        setMode('month');
      }
    }
  };

  const display = (() => {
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
    return (
      placeholder ?? (picker === 'month' ? text.placeholderMonth : text.placeholder)
    );
  })();

  // 标题：中文「2026年6月」，英文「June 2026」。
  const monthTitle =
    locale === 'zh-cn'
      ? `${viewDate.getFullYear()}年${viewDate.getMonth() + 1}月`
      : `${monthLabels(locale)[viewDate.getMonth()]} ${viewDate.getFullYear()}`;

  const hasValue = range ? Boolean(rangeStart || selectedRange) : Boolean(selectedSingle || pending);
  const state = open ? 'open' : 'closed';
  const shownMonths = range ? [viewDate, addMonths(viewDate, 1)] : [viewDate];

  return (
    <div
      {...rest}
      ref={rootRef}
      data-part="root"
      className={cx(
        'animal-date-picker',
        `animal-date-picker--${size}`,
        range && 'animal-date-picker--range',
        status && `animal-date-picker--${status}`,
        className,
      )}
      data-state={state}
      {...(disabled ? { 'data-disabled': '' } : {})}
      onKeyDown={handleKeyDown}
    >
      <div
        ref={triggerRef}
        data-part="trigger"
        className="animal-date-picker__trigger"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? panelId : undefined}
        aria-disabled={disabled || undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        tabIndex={disabled ? -1 : 0}
        onClick={() => {
          if (!disabled) setOpen(!open);
        }}
      >
        <span
          data-part="value"
          className="animal-date-picker__value"
          {...(hasValue ? {} : { 'data-placeholder': '' })}
        >
          {display}
        </span>

        {allowClear && hasValue && !disabled && (
          <button
            type="button"
            data-part="clear"
            className="animal-date-picker__clear"
            aria-label={text.clearAria}
            onClick={handleClear}
            onMouseDown={(event) => event.preventDefault()}
          >
            ×
          </button>
        )}

        <span data-part="icon" className="animal-date-picker__icon" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <rect x="1.8" y="2.8" width="10.4" height="9.4" rx="2" stroke="currentColor" strokeWidth="1.4" />
            <path d="M1.8 5.8h10.4M4.6 1.6v2.4M9.4 1.6v2.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </span>
      </div>

      {open && (
        <div
          id={panelId}
          data-part="panel"
          className="animal-date-picker__panel"
          data-side={placement.side}
          data-align={placement.align}
          role="dialog"
          aria-label={text.panelAria}
          onMouseLeave={() => setHover(null)}
        >
          <div data-part="header" className="animal-date-picker__header">
            <button
              type="button"
              data-part="prev"
              className="animal-date-picker__prev"
              aria-label={mode === 'year' ? text.prevYear : text.prevMonth}
              disabled={mode === 'year'}
              onClick={() => {
                if (mode === 'date') shiftView(-1);
              }}
              onMouseDown={(event) => event.preventDefault()}
            >
              ‹
            </button>
            <div data-part="nav" className="animal-date-picker__nav">
              {mode === 'date' && (
                <button
                  type="button"
                  data-part="title"
                  className="animal-date-picker__title"
                  disabled={range}
                  onClick={() => {
                    if (!range) setMode('month');
                  }}
                  onMouseDown={(event) => event.preventDefault()}
                >
                  {monthTitle}
                </button>
              )}
              {mode === 'month' && (
                <button
                  type="button"
                  data-part="title"
                  className="animal-date-picker__title"
                  onClick={() => setMode('year')}
                  onMouseDown={(event) => event.preventDefault()}
                >
                  {viewDate.getFullYear()}
                </button>
              )}
              {mode === 'year' && (
                <span data-part="title" className="animal-date-picker__title animal-date-picker__title--static">
                  {`${yearGrid(viewDate)[0]} – ${yearGrid(viewDate)[11]}`}
                </span>
              )}
            </div>
            <button
              type="button"
              data-part="next"
              className="animal-date-picker__next"
              aria-label={mode === 'year' ? text.nextYear : text.nextMonth}
              disabled={mode === 'year'}
              onClick={() => {
                if (mode === 'date') shiftView(1);
              }}
              onMouseDown={(event) => event.preventDefault()}
            >
              ›
            </button>
          </div>

          <div data-part="bodies" className="animal-date-picker__bodies">
            {shownMonths.map((month, index) => (
              <div key={index} data-part="body" className="animal-date-picker__body">
                {mode === 'date' && (
                  <>
                    <div data-part="weekRow" className="animal-date-picker__week-row">
                      {weekdayLabels(locale).map((label) => (
                        <div
                          key={label}
                          data-part="weekCell"
                          className="animal-date-picker__week-cell"
                        >
                          {label}
                        </div>
                      ))}
                    </div>
                    <div
                      ref={(node) => {
                        gridRefs.current[index] = node;
                      }}
                      data-part="grid"
                      className="animal-date-picker__grid"
                      role="grid"
                    >
                      {monthMatrix(month).map((cell) => renderDayCell(cell, month))}
                    </div>
                  </>
                )}
                {mode === 'month' && (
                  <div data-part="grid" className="animal-date-picker__grid animal-date-picker__grid--panel">
                    {monthLabels(locale).map((label, monthIndex) =>
                      renderPanelCell(
                        label,
                        monthIndex === viewDate.getMonth() && sameMonth(viewDate, month),
                        () => {
                          setViewDate(createDate(month.getFullYear(), monthIndex, 1));
                          setFocusDate(createDate(month.getFullYear(), monthIndex, 1));
                          setMode('date');
                        },
                        month.getFullYear() * 12 + monthIndex,
                      ),
                    )}
                  </div>
                )}
                {mode === 'year' && (
                  <div data-part="grid" className="animal-date-picker__grid animal-date-picker__grid--panel">
                    {yearGrid(viewDate).map((year) =>
                      renderPanelCell(
                        String(year),
                        year === viewDate.getFullYear(),
                        () => {
                          setViewDate(createDate(year, viewDate.getMonth(), 1));
                          setFocusDate(createDate(year, viewDate.getMonth(), 1));
                          setMode('month');
                        },
                        year,
                      ),
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div data-part="footer" className="animal-date-picker__footer">
            {showToday && (
              <button
                type="button"
                data-part="today"
                className="animal-date-picker__today"
                onClick={handleToday}
                onMouseDown={(event) => event.preventDefault()}
              >
                {text.today}
              </button>
            )}
            <button
              type="button"
              data-part="confirm"
              className="animal-date-picker__confirm"
              onClick={confirm}
              onMouseDown={(event) => event.preventDefault()}
            >
              {text.confirm}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  /** 一个日期格：状态全部走 data-*，选中与范围高亮由 core 的 resolveRangeCell 判定。 */
  function renderDayCell(cell: CalendarCell, month: Date) {
    const rangeState = range
      ? resolveRangeCell(cell.date, { rangeStart, rangeEnd, hover }, selectedRange)
      : { isStart: false, isEnd: false, inRange: false };
    const isSelected = range
      ? false
      : sameDay(cell.date, pending ?? selectedSingle ?? new Date(0));
    const isActive = sameDay(cell.date, focusDate);
    const cellDisabled = isCellDisabled(cell.date);

    return (
      <button
        key={cell.key}
        type="button"
        data-part="cell"
        className="animal-date-picker__cell"
        role="gridcell"
        tabIndex={isActive ? 0 : -1}
        aria-selected={isSelected || rangeState.isStart || rangeState.isEnd}
        aria-disabled={cellDisabled || undefined}
        aria-label={formatDayLabel(cell.date, locale)}
        data-outside={cell.outside ? '' : undefined}
        data-today={today && sameDay(cell.date, today) ? '' : undefined}
        data-selected={isSelected ? '' : undefined}
        data-range-start={rangeState.isStart ? '' : undefined}
        data-range-end={rangeState.isEnd ? '' : undefined}
        data-in-range={rangeState.inRange ? '' : undefined}
        data-active={isActive ? '' : undefined}
        data-disabled={cellDisabled ? '' : undefined}
        onClick={() => pickDate(cell.date)}
        onMouseEnter={() => {
          if (range && rangeStart && !rangeEnd && sameMonth(cell.date, month)) setHover(cell.date);
        }}
      >
        {cell.date.getDate()}
      </button>
    );
  }

  /** 月 / 年面板里的一个选项。 */
  function renderPanelCell(
    label: string,
    isSelected: boolean,
    onPick: () => void,
    key: number,
  ) {
    return (
      <button
        key={key}
        type="button"
        data-part="panelCell"
        className="animal-date-picker__panel-cell"
        data-selected={isSelected ? '' : undefined}
        onClick={onPick}
        onMouseDown={(event) => event.preventDefault()}
      >
        {label}
      </button>
    );
  }
}

/** 打开时的初始视图：优先当前值，其次今天。 */
function initialView(value: DatePickerValue, range: boolean): Date {
  if (range) {
    const parsed = toRange(value);
    return startOfMonth(parsed?.start ?? new Date());
  }
  return startOfMonth(parseDateValue(typeof value === 'string' ? value : null) ?? new Date());
}

/** 范围值 → { start, end }；任一端非法或不是数组时返回 null。 */
function toRange(value: DatePickerValue): DateRange | null {
  if (!Array.isArray(value)) return null;
  const start = parseDateValue(value[0]);
  const end = parseDateValue(value[1]);
  return start && end ? { start, end } : null;
}

DatePicker.displayName = 'DatePicker';

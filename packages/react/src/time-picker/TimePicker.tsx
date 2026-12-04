'use client';

import {
  TIME_PICKER_ITEM_HEIGHT,
  TIME_PICKER_PANEL_WIDTH,
  TIME_PICKER_PANEL_WIDTH_NO_SECONDS,
  computeTimePanelPlacement,
  formatTimeValue,
  hasSecondsToken,
  isControlled,
  parseTimeValue,
  timeListScrollTop,
  timePartOptions,
  toTimeValue,
  type TimePanelPlacement,
  type TimePart,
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

export type TimePickerSize = 'small' | 'middle' | 'large';
export type TimePickerStatus = 'error' | 'warning';

export interface TimePickerProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange' | 'defaultValue'> {
  /** 当前时间 `HH:mm:ss`；清空态传 null */
  value?: string | null;
  /** 非受控的初始时间 */
  defaultValue?: string | null;
  /** 值变化回调；清空时收到 null */
  onChange?: (value: string | null) => void;
  /** 未选中时的提示文案；缺省取 messages.placeholder */
  placeholder?: string;
  /** 禁用全部交互 */
  disabled?: boolean;
  /** 有值时显示清除按钮 */
  allowClear?: boolean;
  /** 触发区高度与字号 */
  size?: TimePickerSize;
  /** 校验状态 */
  status?: TimePickerStatus;
  /** 展示格式；含裸 ss 时显示秒列 */
  format?: string;
  /** 小时列步进 */
  hourStep?: number;
  /** 分钟列步进 */
  minuteStep?: number;
  /** 秒列步进 */
  secondStep?: number;
  /** 展开状态（受控） */
  open?: boolean;
  /** 展开状态变化 */
  onOpenChange?: (open: boolean) => void;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['time-picker']>;
  /** 无可见 label 时的无障碍名 */
  ariaLabel?: string;
  /** 关联外部可见 label 的 id */
  ariaLabelledby?: string;
}

const pad2 = (value: number) => String(value).padStart(2, '0');

/**
 * TimePicker —— L2（tools/contracts/contracts/time-picker.ts）。
 *
 * 解析、格式化、列项、滚动偏移与面板方向都来自 `@animal-island/core`；
 * 这里只负责事件绑定与渲染。面板不做退场动画：与 Modal / Select 一致，
 * 关闭即卸载，入场由 CSS keyframes 承担。
 */
export function TimePicker({
  value,
  defaultValue,
  onChange,
  placeholder,
  disabled = false,
  allowClear = false,
  size = 'middle',
  status,
  format = 'HH:mm:ss',
  hourStep = 1,
  minuteStep = 1,
  secondStep = 1,
  open: openProp,
  onOpenChange,
  messages,
  ariaLabel,
  ariaLabelledby,
  className,
  ...rest
}: TimePickerProps) {
  const text = useScopedMessages('time-picker', messages);

  const [innerValue, setInnerValue] = useState<string | null>(defaultValue ?? null);
  const [innerOpen, setInnerOpen] = useState(false);
  const [pending, setPending] = useState<TimePart | null>(null);
  const [placement, setPlacement] = useState<TimePanelPlacement>({
    side: 'below',
    align: 'start',
  });

  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const hourListRef = useRef<HTMLDivElement | null>(null);
  const minuteListRef = useRef<HTMLDivElement | null>(null);
  const secondListRef = useRef<HTMLDivElement | null>(null);

  const controlled = isControlled(value);
  const currentValue = controlled ? (value ?? null) : innerValue;
  const parsed = parseTimeValue(currentValue);
  const open = openProp !== undefined ? openProp : innerOpen;
  const showSeconds = hasSecondsToken(format);

  const instanceId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const panelId = `animal-time-picker-${instanceId}-panel`;

  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setInnerOpen(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  // 打开时重置待选值用的是「打开那一刻」的值，因此放进 ref：
  // 若直接依赖 currentValue，外部改值会把用户正在选的值冲掉。
  const currentValueRef = useRef(currentValue);
  useEffect(() => {
    currentValueRef.current = currentValue;
  }, [currentValue]);

  const { hours, minutes, seconds } = timePartOptions(format, {
    hours: hourStep,
    minutes: minuteStep,
    seconds: secondStep,
  });

  // 展开时：重置待选值、算面板方向、把选中项滚到列中央。
  useEffect(() => {
    if (!open) return undefined;

    const part = parseTimeValue(currentValueRef.current) ?? { h: 0, m: 0, s: 0 };
    setPending(part);

    if (rootRef.current) {
      setPlacement(
        computeTimePanelPlacement({
          trigger: rootRef.current.getBoundingClientRect(),
          viewport: { width: window.innerWidth, height: window.innerHeight },
          panelWidth: showSeconds ? TIME_PICKER_PANEL_WIDTH : TIME_PICKER_PANEL_WIDTH_NO_SECONDS,
        }),
      );
    }

    // 面板要等这一帧渲染完才量得到列表高度。
    const frame = requestAnimationFrame(() => {
      const center = (list: HTMLDivElement | null, unit: number, step: number) => {
        if (!list) return;
        list.scrollTop = timeListScrollTop(unit, step, list.clientHeight, TIME_PICKER_ITEM_HEIGHT);
      };
      center(hourListRef.current, part.h, hourStep);
      center(minuteListRef.current, part.m, minuteStep);
      if (showSeconds) center(secondListRef.current, part.s, secondStep);
    });

    return () => cancelAnimationFrame(frame);
  }, [open, showSeconds, hourStep, minuteStep, secondStep]);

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

  const confirm = () => {
    if (!pending) return;
    const next = toTimeValue(pending);
    if (next !== currentValue) {
      if (!controlled) setInnerValue(next);
      onChange?.(next);
    }
    setOpen(false);
    triggerRef.current?.focus();
  };

  const pickUnit = (next: TimePart) => setPending(next);

  const handleNow = () => {
    const now = new Date();
    setPending({ h: now.getHours(), m: now.getMinutes(), s: now.getSeconds() });
  };

  const handleClear = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (!controlled) setInnerValue(null);
    onChange?.(null);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;

    if (!open) {
      if (
        event.key === 'Enter' ||
        event.key === ' ' ||
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp'
      ) {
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

    // 只有 trigger 上的 Enter 表示「确定」；列项上的 Enter 交给原生 click 选中。
    if (event.key === 'Enter' && event.target === triggerRef.current) {
      event.preventDefault();
      confirm();
    }
  };

  const display = (() => {
    if (open && pending) return formatTimeValue(pending, format);
    if (parsed) return formatTimeValue(parsed, format);
    return placeholder ?? text.placeholder;
  })();

  const state = open ? 'open' : 'closed';

  return (
    <div
      {...rest}
      ref={rootRef}
      data-part="root"
      className={cx(
        'animal-time-picker',
        `animal-time-picker--${size}`,
        !showSeconds && 'animal-time-picker--two-columns',
        status && `animal-time-picker--${status}`,
        className,
      )}
      data-state={state}
      {...(disabled ? { 'data-disabled': '' } : {})}
      onKeyDown={handleKeyDown}
      onBlur={(event) => {
        // 只有焦点明确移到 root 之外才关闭；点击面板空白处 relatedTarget 为 null，交给 mousedown。
        if (open && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) {
          setOpen(false);
        }
      }}
    >
      <div
        ref={triggerRef}
        data-part="trigger"
        className="animal-time-picker__trigger"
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
          className="animal-time-picker__value"
          {...(parsed || (open && pending) ? {} : { 'data-placeholder': '' })}
        >
          {display}
        </span>

        {allowClear && currentValue && !disabled && (
          <button
            type="button"
            data-part="clear"
            className="animal-time-picker__clear"
            aria-label={text.clearAria}
            onClick={handleClear}
            onMouseDown={(event) => event.preventDefault()}
          >
            ×
          </button>
        )}

        <span data-part="icon" className="animal-time-picker__icon" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.4" />
            <path
              d="M7 4.2V7l2 1.2"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        </span>
      </div>

      {open && (
        <div
          id={panelId}
          data-part="panel"
          className="animal-time-picker__panel"
          data-side={placement.side}
          data-align={placement.align}
          role="dialog"
          aria-label={text.panelAria}
        >
          <div data-part="columns" className="animal-time-picker__columns">
            <Column
              listRef={hourListRef}
              title={text.hourUnit}
              unit={text.hourUnit}
              values={hours}
              selected={pending?.h}
              onPick={(h) => pickUnit({ ...(pending ?? { h: 0, m: 0, s: 0 }), h })}
            />
            <Column
              listRef={minuteListRef}
              title={text.minuteUnit}
              unit={text.minuteUnit}
              values={minutes}
              selected={pending?.m}
              onPick={(m) => pickUnit({ ...(pending ?? { h: 0, m: 0, s: 0 }), m })}
            />
            {showSeconds && (
              <Column
                listRef={secondListRef}
                title={text.secondUnit}
                unit={text.secondUnit}
                values={seconds}
                selected={pending?.s}
                onPick={(s) => pickUnit({ ...(pending ?? { h: 0, m: 0, s: 0 }), s })}
              />
            )}
          </div>

          <div data-part="footer" className="animal-time-picker__footer">
            <button
              type="button"
              data-part="now"
              className="animal-time-picker__now"
              onClick={handleNow}
              onMouseDown={(event) => event.preventDefault()}
            >
              {text.now}
            </button>
            <button
              type="button"
              data-part="confirm"
              className="animal-time-picker__confirm"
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
}

/** 一列：标题 + 可点列表。三个列表结构相同，只有取值范围与单位不同。 */
function Column({
  listRef,
  title,
  unit,
  values,
  selected,
  onPick,
}: {
  listRef: { current: HTMLDivElement | null };
  title: string;
  unit: string;
  values: number[];
  selected: number | undefined;
  onPick: (value: number) => void;
}) {
  return (
    <div data-part="column" className="animal-time-picker__column">
      <div data-part="columnTitle" className="animal-time-picker__column-title">
        {title}
      </div>
      <div ref={listRef} data-part="list" className="animal-time-picker__list">
        {values.map((value) => (
          <button
            key={value}
            type="button"
            data-part="option"
            className="animal-time-picker__option"
            {...(value === selected ? { 'data-selected': '' } : {})}
            aria-label={`${value} ${unit}`}
            onClick={() => onPick(value)}
            onMouseDown={(event) => event.preventDefault()}
          >
            {pad2(value)}
          </button>
        ))}
      </div>
    </div>
  );
}

TimePicker.displayName = 'TimePicker';

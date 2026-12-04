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
import { For, Show, createEffect, createMemo, createSignal, createUniqueId, omit, untrack } from 'solid-js';
import type { JSX } from '@solidjs/web';

import { useScopedMessages } from '../internal/environment.js';

export type TimePickerSize = 'small' | 'middle' | 'large';
export type TimePickerStatus = 'error' | 'warning';

export interface TimePickerProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'onChange' | 'defaultValue'> {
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
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

interface ColumnDef {
  key: 'h' | 'm' | 's';
  title: string;
  unit: string;
  values: number[];
}

const pad2 = (value: number) => String(value).padStart(2, '0');

/**
 * TimePicker —— L2（tools/contracts/contracts/time-picker.ts）。
 *
 * 解析、格式化、列项、滚动偏移与面板方向来自 core；关闭即卸载，入场由 CSS 承担。
 */
export function TimePicker(props: TimePickerProps): JSX.Element {
  const rest = omit(
    props,
    'value',
    'defaultValue',
    'onChange',
    'placeholder',
    'disabled',
    'allowClear',
    'size',
    'status',
    'format',
    'hourStep',
    'minuteStep',
    'secondStep',
    'open',
    'onOpenChange',
    'messages',
    'ariaLabel',
    'ariaLabelledby',
    'class',
  );

  const text = useScopedMessages('time-picker', props.messages);

  const instanceId = createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '');
  const panelId = `animal-time-picker-${instanceId}-panel`;

  const [innerValue, setInnerValue] = createSignal<string | null>(props.defaultValue ?? null);
  const [innerOpen, setInnerOpen] = createSignal(false);
  const [pending, setPending] = createSignal<TimePart | null>(null);
  const [placement, setPlacement] = createSignal<TimePanelPlacement>({
    side: 'below',
    align: 'start',
  });

  let rootEl: HTMLDivElement | undefined;
  let triggerEl: HTMLDivElement | undefined;
  let hourListEl: HTMLDivElement | undefined;
  let minuteListEl: HTMLDivElement | undefined;
  let secondListEl: HTMLDivElement | undefined;

  const controlled = () => isControlled(props.value);
  const currentValue = () => (controlled() ? (props.value ?? null) : innerValue());
  const parsed = () => parseTimeValue(currentValue());
  const open = () => (props.open !== undefined ? props.open : innerOpen());
  const showSeconds = () => hasSecondsToken(props.format ?? 'HH:mm:ss');

  const columns = createMemo(() =>
    timePartOptions(props.format ?? 'HH:mm:ss', {
      hours: props.hourStep ?? 1,
      minutes: props.minuteStep ?? 1,
      seconds: props.secondStep ?? 1,
    }),
  );

  const columnDefs = createMemo<ColumnDef[]>(() => {
    const list: ColumnDef[] = [
      { key: 'h', title: text().hourUnit, unit: text().hourUnit, values: columns().hours },
      { key: 'm', title: text().minuteUnit, unit: text().minuteUnit, values: columns().minutes },
    ];
    if (showSeconds()) {
      list.push({
        key: 's',
        title: text().secondUnit,
        unit: text().secondUnit,
        values: columns().seconds,
      });
    }
    return list;
  });

  const display = () => {
    if (open() && pending()) return formatTimeValue(pending()!, props.format ?? 'HH:mm:ss');
    if (parsed()) return formatTimeValue(parsed()!, props.format ?? 'HH:mm:ss');
    return props.placeholder ?? text().placeholder;
  };

  const setOpen = (next: boolean) => {
    if (props.open === undefined) setInnerOpen(next);
    props.onOpenChange?.(next);
  };

  const setListRef = (key: 'h' | 'm' | 's', element: HTMLDivElement) => {
    if (key === 'h') hourListEl = element;
    else if (key === 'm') minuteListEl = element;
    else secondListEl = element;
  };

  const pickValue = (key: 'h' | 'm' | 's', value: number) => {
    const base = pending() ?? { h: 0, m: 0, s: 0 };
    setPending(
      key === 'h'
        ? { ...base, h: value }
        : key === 'm'
          ? { ...base, m: value }
          : { ...base, s: value },
    );
  };

  const confirm = () => {
    const part = pending();
    if (!part) return;
    const next = toTimeValue(part);
    if (next !== currentValue()) {
      if (!controlled()) setInnerValue(next);
      props.onChange?.(next);
    }
    setOpen(false);
    triggerEl?.focus();
  };

  const handleNow = () => {
    const now = new Date();
    setPending({ h: now.getHours(), m: now.getMinutes(), s: now.getSeconds() });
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
      triggerEl?.focus();
      return;
    }

    // 只有 trigger 上的 Enter 表示「确定」；列项上的 Enter 交给原生 click 选中。
    if (event.key === 'Enter' && event.target === triggerEl) {
      event.preventDefault();
      confirm();
    }
  };

  // 展开时：重置待选值、算方向、把选中项滚到列中央。
  // untrack：打开那一刻的值只取一次，之后外部改值不该冲掉用户正在选的值。
  createEffect(
    () => open(),
    (isOpen) => {
      if (!isOpen) return undefined;

      const part = untrack(() => parseTimeValue(currentValue())) ?? { h: 0, m: 0, s: 0 };
      setPending(part);

      if (rootEl) {
        setPlacement(
          computeTimePanelPlacement({
            trigger: rootEl.getBoundingClientRect(),
            viewport: { width: window.innerWidth, height: window.innerHeight },
            panelWidth: showSeconds()
              ? TIME_PICKER_PANEL_WIDTH
              : TIME_PICKER_PANEL_WIDTH_NO_SECONDS,
          }),
        );
      }

      const frame = requestAnimationFrame(() => {
        const center = (list: HTMLDivElement | undefined, unit: number, step: number) => {
          if (!list) return;
          list.scrollTop = timeListScrollTop(unit, step, list.clientHeight, TIME_PICKER_ITEM_HEIGHT);
        };
        center(hourListEl, part.h, props.hourStep ?? 1);
        center(minuteListEl, part.m, props.minuteStep ?? 1);
        if (showSeconds()) center(secondListEl, part.s, props.secondStep ?? 1);
      });

      return () => cancelAnimationFrame(frame);
    },
  );

  // 点外部关闭。
  createEffect(
    () => open(),
    (isOpen) => {
      if (!isOpen) return undefined;
      const handlePointerDown = (event: MouseEvent) => {
        if (rootEl && !rootEl.contains(event.target as Node)) setOpen(false);
      };
      document.addEventListener('mousedown', handlePointerDown);
      return () => document.removeEventListener('mousedown', handlePointerDown);
    },
  );

  return (
    <div
      {...rest}
      ref={(element) => {
        rootEl = element;
      }}
      data-part="root"
      class={[
        'animal-time-picker',
        `animal-time-picker--${props.size ?? 'middle'}`,
        !showSeconds() && 'animal-time-picker--two-columns',
        props.status && `animal-time-picker--${props.status}`,
        props.class,
      ]
        .filter(Boolean)
        .join(' ')}
      data-state={open() ? 'open' : 'closed'}
      data-disabled={props.disabled ? '' : undefined}
      onKeyDown={handleKeyDown}
      onBlur={(event) => {
        if (!open()) return;
        const next = event.relatedTarget as Node | null;
        if (next && !(event.currentTarget as HTMLElement).contains(next)) setOpen(false);
      }}
    >
      <div
        ref={(element) => {
          triggerEl = element;
        }}
        data-part="trigger"
        class="animal-time-picker__trigger"
        role="combobox"
        aria-expanded={open() ? ('true' as const) : ('false' as const)}
        aria-haspopup="dialog"
        aria-controls={open() ? panelId : undefined}
        aria-disabled={props.disabled ? ('true' as const) : undefined}
        aria-label={props.ariaLabel}
        aria-labelledby={props.ariaLabelledby}
        tabindex={props.disabled ? -1 : 0}
        onClick={() => {
          if (!props.disabled) setOpen(!open());
        }}
      >
        <span
          data-part="value"
          class="animal-time-picker__value"
          data-placeholder={parsed() || (open() && pending()) ? undefined : ''}
        >
          {display()}
        </span>

        <Show when={props.allowClear && currentValue() && !props.disabled}>
          <button
            type="button"
            data-part="clear"
            class="animal-time-picker__clear"
            aria-label={text().clearAria}
            onClick={handleClear}
            onMouseDown={(event) => event.preventDefault()}
          >
            ×
          </button>
        </Show>

        <span data-part="icon" class="animal-time-picker__icon" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <circle cx="7" cy="7" r="5.5" stroke="currentColor" stroke-width="1.4" />
            <path
              d="M7 4.2V7l2 1.2"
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
          class="animal-time-picker__panel"
          data-side={placement().side}
          data-align={placement().align}
          role="dialog"
          aria-label={text().panelAria}
        >
          <div data-part="columns" class="animal-time-picker__columns">
            <For each={columnDefs()}>
              {(column) => (
                <div data-part="column" class="animal-time-picker__column">
                  <div data-part="columnTitle" class="animal-time-picker__column-title">
                    {column.title}
                  </div>
                  <div
                    ref={(element) => setListRef(column.key, element)}
                    data-part="list"
                    class="animal-time-picker__list"
                  >
                    <For each={column.values}>
                      {(value) => (
                        <button
                          type="button"
                          data-part="option"
                          class="animal-time-picker__option"
                          data-selected={
                            pending() && pending()![column.key] === value ? '' : undefined
                          }
                          aria-label={`${value} ${column.unit}`}
                          onClick={() => pickValue(column.key, value)}
                          onMouseDown={(event) => event.preventDefault()}
                        >
                          {pad2(value)}
                        </button>
                      )}
                    </For>
                  </div>
                </div>
              )}
            </For>
          </div>

          <div data-part="footer" class="animal-time-picker__footer">
            <button
              type="button"
              data-part="now"
              class="animal-time-picker__now"
              onClick={handleNow}
              onMouseDown={(event) => event.preventDefault()}
            >
              {text().now}
            </button>
            <button
              type="button"
              data-part="confirm"
              class="animal-time-picker__confirm"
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

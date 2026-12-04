<script lang="ts">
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
  import { untrack } from 'svelte';

  import { cx } from '../internal/attrs.js';
  import { scopedMessages, useLocale } from '../internal/environment.js';
  import type { TimePickerProps } from './types.js';

  let {
    value,
    defaultValue = null,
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
    class: klass,
    ...rest
  }: TimePickerProps = $props();

  const locale = useLocale();
  const text = $derived(scopedMessages('time-picker', messages, locale));

  const rawId = $props.id();
  const instanceId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const panelId = `animal-time-picker-${instanceId}-panel`;

  const pad2 = (value: number) => String(value).padStart(2, '0');

  // svelte-ignore state_referenced_locally
  let innerValue = $state<string | null>(defaultValue);
  let innerOpen = $state(false);
  let pending = $state<TimePart | null>(null);
  let placement = $state<TimePanelPlacement>({ side: 'below', align: 'start' });

  let rootEl = $state<HTMLElement | null>(null);
  let triggerEl = $state<HTMLElement | null>(null);
  let hourListEl = $state<HTMLElement | null>(null);
  let minuteListEl = $state<HTMLElement | null>(null);
  let secondListEl = $state<HTMLElement | null>(null);

  const controlled = $derived(isControlled(value));
  const currentValue = $derived(controlled ? (value ?? null) : innerValue);
  const parsed = $derived(parseTimeValue(currentValue));
  const open = $derived(openProp !== undefined ? openProp : innerOpen);
  const showSeconds = $derived(hasSecondsToken(format));

  const columns = $derived(
    timePartOptions(format, { hours: hourStep, minutes: minuteStep, seconds: secondStep }),
  );

  interface ColumnDef {
    key: 'h' | 'm' | 's';
    title: string;
    unit: string;
    values: number[];
  }

  const columnDefs = $derived.by((): ColumnDef[] => {
    const list: ColumnDef[] = [
      { key: 'h', title: text.hourUnit, unit: text.hourUnit, values: columns.hours },
      { key: 'm', title: text.minuteUnit, unit: text.minuteUnit, values: columns.minutes },
    ];
    if (showSeconds) {
      list.push({
        key: 's',
        title: text.secondUnit,
        unit: text.secondUnit,
        values: columns.seconds,
      });
    }
    return list;
  });

  const display = $derived.by(() => {
    if (open && pending) return formatTimeValue(pending, format);
    if (parsed) return formatTimeValue(parsed, format);
    return placeholder ?? text.placeholder;
  });

  const rootClass = $derived(
    cx(
      'animal-time-picker',
      `animal-time-picker--${size}`,
      !showSeconds && 'animal-time-picker--two-columns',
      status && `animal-time-picker--${status}`,
      className,
      klass,
    ),
  );

  function setOpen(next: boolean) {
    if (openProp === undefined) innerOpen = next;
    untrack(() => onOpenChange?.(next));
  }

  function setListRef(key: 'h' | 'm' | 's', element: HTMLElement | null) {
    if (key === 'h') hourListEl = element;
    else if (key === 'm') minuteListEl = element;
    else secondListEl = element;
  }

  /**
   * 把列节点登记到对应的局部变量。
   *
   * Svelte 的 `bind:this` 只接受变量，不能接回调，因此用 action；
   * 列的 key 在生命周期内不变，不需要 update。
   */
  function listRef(node: HTMLElement, key: 'h' | 'm' | 's') {
    setListRef(key, node);
    return {
      destroy() {
        setListRef(key, null);
      },
    };
  }

  function pickValue(key: 'h' | 'm' | 's', next: number) {
    const base = pending ?? { h: 0, m: 0, s: 0 };
    pending =
      key === 'h'
        ? { ...base, h: next }
        : key === 'm'
          ? { ...base, m: next }
          : { ...base, s: next };
  }

  function confirm() {
    const part = pending;
    if (!part) return;
    const next = toTimeValue(part);
    if (next !== currentValue) {
      if (!controlled) innerValue = next;
      untrack(() => onChange?.(next));
    }
    setOpen(false);
    triggerEl?.focus();
  }

  function handleNow() {
    const now = new Date();
    pending = { h: now.getHours(), m: now.getMinutes(), s: now.getSeconds() };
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
  }

  function handleBlur(event: FocusEvent) {
    if (!open) return;
    const next = event.relatedTarget as Node | null;
    if (next && !(event.currentTarget as HTMLElement).contains(next)) setOpen(false);
  }

  function handlePointerDown(event: MouseEvent) {
    if (rootEl && !rootEl.contains(event.target as Node)) setOpen(false);
  }

  function setPending(part: TimePart) {
    pending = part;
  }

  // 展开时：重置待选值、算方向、把选中项滚到列中央。
  $effect(() => {
    if (!open) return;

    // untrack：打开那一刻的值只取一次，之后外部改值不该冲掉用户正在选的值。
    const part = untrack(() => parseTimeValue(currentValue)) ?? { h: 0, m: 0, s: 0 };
    setPending(part);

    if (rootEl) {
      placement = computeTimePanelPlacement({
        trigger: rootEl.getBoundingClientRect(),
        viewport: { width: window.innerWidth, height: window.innerHeight },
        panelWidth: showSeconds ? TIME_PICKER_PANEL_WIDTH : TIME_PICKER_PANEL_WIDTH_NO_SECONDS,
      });
    }

    const frame = requestAnimationFrame(() => {
      const center = (list: HTMLElement | null, unit: number, step: number) => {
        if (!list) return;
        list.scrollTop = timeListScrollTop(unit, step, list.clientHeight, TIME_PICKER_ITEM_HEIGHT);
      };
      center(hourListEl, part.h, hourStep);
      center(minuteListEl, part.m, minuteStep);
      if (showSeconds) center(secondListEl, part.s, secondStep);
    });

    return () => cancelAnimationFrame(frame);
  });

  // 点外部关闭。
  $effect(() => {
    if (!open) return;
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  });
</script>

<div
  {...rest}
  bind:this={rootEl}
  data-part="root"
  class={rootClass}
  data-state={open ? 'open' : 'closed'}
  data-disabled={disabled ? '' : undefined}
  onkeydown={handleKeyDown}
  onblur={handleBlur}
>
  <!--
    键盘事件由 root 的 keydown 统一处理（Enter / Space / Arrow 打开，Escape 关闭），
    静态分析看不出这条链路，因此在这里显式忽略。
  -->
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <div
    bind:this={triggerEl}
    data-part="trigger"
    class="animal-time-picker__trigger"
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
      class="animal-time-picker__value"
      data-placeholder={parsed || (open && pending) ? undefined : ''}
    >
      {display}
    </span>

    {#if allowClear && currentValue && !disabled}
      <button
        type="button"
        data-part="clear"
        class="animal-time-picker__clear"
        aria-label={text.clearAria}
        onclick={handleClear}
        onmousedown={(event) => event.preventDefault()}
      >
        ×
      </button>
    {/if}

    <span data-part="icon" class="animal-time-picker__icon" aria-hidden="true">
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <circle cx="7" cy="7" r="5.5" stroke="currentColor" stroke-width="1.4"></circle>
        <path
          d="M7 4.2V7l2 1.2"
          stroke="currentColor"
          stroke-width="1.4"
          stroke-linecap="round"
        ></path>
      </svg>
    </span>
  </div>

  {#if open}
    <div
      id={panelId}
      data-part="panel"
      class="animal-time-picker__panel"
      data-side={placement.side}
      data-align={placement.align}
      role="dialog"
      aria-label={text.panelAria}
    >
      <div data-part="columns" class="animal-time-picker__columns">
        {#each columnDefs as column (column.key)}
          <div data-part="column" class="animal-time-picker__column">
            <div data-part="columnTitle" class="animal-time-picker__column-title">
              {column.title}
            </div>
            <div
              use:listRef={column.key}
              data-part="list"
              class="animal-time-picker__list"
            >
              {#each column.values as optionValue (optionValue)}
                <button
                  type="button"
                  data-part="option"
                  class="animal-time-picker__option"
                  data-selected={pending && pending[column.key] === optionValue ? '' : undefined}
                  aria-label={`${optionValue} ${column.unit}`}
                  onclick={() => pickValue(column.key, optionValue)}
                  onmousedown={(event) => event.preventDefault()}
                >
                  {pad2(optionValue)}
                </button>
              {/each}
            </div>
          </div>
        {/each}
      </div>

      <div data-part="footer" class="animal-time-picker__footer">
        <button
          type="button"
          data-part="now"
          class="animal-time-picker__now"
          onclick={handleNow}
          onmousedown={(event) => event.preventDefault()}
        >
          {text.now}
        </button>
        <button
          type="button"
          data-part="confirm"
          class="animal-time-picker__confirm"
          onclick={confirm}
          onmousedown={(event) => event.preventDefault()}
        >
          {text.confirm}
        </button>
      </div>
    </div>
  {/if}
</div>

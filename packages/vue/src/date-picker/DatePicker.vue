<script setup lang="ts">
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
  type TimePanelPlacement,
} from '@animal-island/core';
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, watch } from 'vue';
import type { ClassValue } from 'vue';

import { useScopedMessages } from '../internal/environment.js';
import { useInstanceId } from '../internal/id.js';
import type { DatePickerEmits, DatePickerProps, DatePickerValue } from './types.js';

defineOptions({ name: 'DatePicker', inheritAttrs: false });

const props = withDefaults(defineProps<DatePickerProps>(), {
  value: undefined,
  defaultValue: null,
  range: false,
  picker: 'date',
  placeholder: undefined,
  disabled: false,
  allowClear: false,
  size: 'middle',
  status: undefined,
  format: undefined,
  disabledDate: undefined,
  open: undefined,
  showToday: true,
  locale: 'zh-cn',
  messages: undefined,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  className: undefined,
});

const emit = defineEmits<DatePickerEmits>();
const attrs = useAttrs();
const text = useScopedMessages('date-picker', () => props.messages);

type PanelMode = 'date' | 'month' | 'year';

const PANEL_WIDTH = 300;
const PANEL_WIDTH_RANGE = 620;
const PANEL_HEIGHT = 340;

/** 打开时的初始视图：优先当前值，其次今天。 */
function initialView(value: DatePickerValue): Date {
  if (props.range) {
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

const innerValue = ref<DatePickerValue>(props.defaultValue ?? null);
const innerOpen = ref(false);
const viewDate = ref<Date>(initialView(props.defaultValue ?? null));
const mode = ref<PanelMode>(props.picker === 'month' && !props.range ? 'month' : 'date');
const pending = ref<Date | null>(null);
const rangeStart = ref<Date | null>(null);
const rangeEnd = ref<Date | null>(null);
const hover = ref<Date | null>(null);
const focusDate = ref<Date>(initialView(props.defaultValue ?? null));
const placement = ref<TimePanelPlacement>({ side: 'below', align: 'start' });
// 「今天」在服务端与客户端首帧可能不同；挂载后再取。
const today = ref<Date | null>(null);
onMounted(() => {
  today.value = new Date();
});

const rootRef = ref<HTMLElement | null>(null);
const triggerRef = ref<HTMLElement | null>(null);

const controlled = computed(() => isControlled(props.value));
const currentValue = computed<DatePickerValue>(() =>
  controlled.value ? (props.value ?? null) : innerValue.value,
);
const open = computed(() => (props.open !== undefined ? props.open : innerOpen.value));
const displayFormat = computed(
  () => props.format ?? (props.picker === 'month' && !props.range ? 'YYYY-MM' : 'YYYY-MM-DD'),
);

const instanceId = useInstanceId('animal-date-picker');
const panelId = `${instanceId}-panel`;

const selectedSingle = computed(() =>
  props.range
    ? null
    : parseDateValue(typeof currentValue.value === 'string' ? currentValue.value : null, {
        monthOnly: props.picker === 'month',
      }),
);
const selectedRange = computed(() => (props.range ? toRange(currentValue.value) : null));

const passedAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  return rest;
});

const rootClass = computed<ClassValue>(() => [
  'animal-date-picker',
  `animal-date-picker--${props.size}`,
  props.range && 'animal-date-picker--range',
  props.status && `animal-date-picker--${props.status}`,
  props.className,
  attrs['class'] as ClassValue,
]);

function setOpen(next: boolean) {
  if (props.open === undefined) innerOpen.value = next;
  emit('update:open', next);
  emit('openChange', next);
}

const isCellDisabled = (date: Date) => props.disabledDate?.(date) === true;

/** 打开时把视图重置到当前值（无值则今天），并清空进行中的选择。 */
watch(open, (isOpen) => {
  if (!isOpen) return;
  const base = props.range
    ? (toRange(currentValue.value)?.start ?? new Date())
    : (parseDateValue(typeof currentValue.value === 'string' ? currentValue.value : null, {
        monthOnly: props.picker === 'month',
      }) ?? new Date());
  viewDate.value = startOfMonth(base);
  focusDate.value = base;
  mode.value = props.picker === 'month' && !props.range ? 'month' : 'date';
  pending.value = null;
  rangeStart.value = null;
  rangeEnd.value = null;
  hover.value = null;

  if (rootRef.value) {
    placement.value = computeTimePanelPlacement({
      trigger: rootRef.value.getBoundingClientRect(),
      viewport: { width: window.innerWidth, height: window.innerHeight },
      panelWidth: props.range ? PANEL_WIDTH_RANGE : PANEL_WIDTH,
      panelHeight: PANEL_HEIGHT,
    });
  }
});

function handlePointerDown(event: MouseEvent) {
  if (rootRef.value && !rootRef.value.contains(event.target as Node)) setOpen(false);
}

watch(open, (isOpen, _old, onCleanup) => {
  if (!isOpen) return;
  document.addEventListener('mousedown', handlePointerDown);
  onCleanup(() => document.removeEventListener('mousedown', handlePointerDown));
});

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handlePointerDown);
});

function shiftView(months: number) {
  viewDate.value = addMonths(viewDate.value, months);
}

/** 点选：日期模式改待选值；范围模式推进到下一个端点。 */
function pickDate(date: Date) {
  if (isCellDisabled(date)) return;
  focusDate.value = date;
  if (!sameMonth(date, viewDate.value) && mode.value === 'date') viewDate.value = startOfMonth(date);

  if (!props.range) {
    pending.value = date;
    return;
  }
  const next = advanceRangeClick(
    { rangeStart: rangeStart.value, rangeEnd: rangeEnd.value },
    date,
  );
  rangeStart.value = next.rangeStart;
  rangeEnd.value = next.rangeEnd;
}

function confirm() {
  if (!props.range) {
    if (pending.value) {
      const next = props.picker === 'month' ? toMonthValue(pending.value) : toDayValue(pending.value);
      if (!controlled.value) innerValue.value = next;
      emit('update:value', next);
      emit('change', next);
    }
    setOpen(false);
    triggerRef.value?.focus();
    return;
  }
  if (rangeStart.value && rangeEnd.value) {
    const next: [string, string] = [toDayValue(rangeStart.value), toDayValue(rangeEnd.value)];
    if (!controlled.value) innerValue.value = next;
    emit('update:value', next);
    emit('change', next);
  }
  setOpen(false);
  triggerRef.value?.focus();
}

function handleToday() {
  const now = today.value ?? new Date();
  viewDate.value = startOfMonth(now);
  focusDate.value = now;
  if (mode.value !== 'year') {
    mode.value = props.picker === 'month' && !props.range ? 'month' : 'date';
  }
  if (!props.range) pending.value = now;
}

function handleClear(event: MouseEvent) {
  event.stopPropagation();
  if (!controlled.value) innerValue.value = null;
  emit('update:value', null);
  emit('change', null);
  triggerRef.value?.focus();
}

function handleKeyDown(event: KeyboardEvent) {
  if (props.disabled) return;

  if (!open.value) {
    if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      setOpen(true);
    }
    return;
  }

  if (event.key === 'Escape') {
    event.preventDefault();
    setOpen(false);
    triggerRef.value?.focus();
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
    if (mode.value === 'date') {
      const next = addDays(focusDate.value, dayDelta);
      focusDate.value = next;
      if (!sameMonth(next, viewDate.value)) viewDate.value = startOfMonth(next);
    } else if (mode.value === 'month') {
      const next = addMonths(focusDate.value, dayDelta > 0 ? 1 : -1);
      focusDate.value = next;
      viewDate.value = startOfMonth(next);
    } else {
      const next = addYears(focusDate.value, dayDelta > 0 ? 1 : -1);
      focusDate.value = next;
      viewDate.value = startOfMonth(next);
    }
    return;
  }

  if (event.key === 'PageUp' || event.key === 'PageDown') {
    event.preventDefault();
    const delta = event.key === 'PageUp' ? -1 : 1;
    if (mode.value === 'date') {
      const next = addMonths(focusDate.value, delta);
      focusDate.value = next;
      viewDate.value = startOfMonth(next);
    } else if (mode.value === 'month') {
      const next = addYears(focusDate.value, delta);
      focusDate.value = next;
      viewDate.value = startOfMonth(next);
    } else {
      const next = addYears(focusDate.value, delta * 12);
      focusDate.value = next;
      viewDate.value = startOfMonth(next);
    }
    return;
  }

  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    if (event.target === triggerRef.value) {
      confirm();
    } else if (mode.value === 'date') {
      pickDate(focusDate.value);
    } else if (mode.value === 'month') {
      viewDate.value = startOfMonth(focusDate.value);
      mode.value = 'date';
    } else {
      mode.value = 'month';
    }
  }
}

const display = computed(() => {
  if (props.range) {
    const start = rangeStart.value ?? selectedRange.value?.start ?? null;
    const end = rangeEnd.value ?? selectedRange.value?.end ?? null;
    if (start && end) {
      return `${formatDateValue(start, displayFormat.value, props.locale)} ${text.value.separator} ${formatDateValue(end, displayFormat.value, props.locale)}`;
    }
    if (start) return formatDateValue(start, displayFormat.value, props.locale);
    return props.placeholder ?? text.value.placeholderRange;
  }
  const active = pending.value ?? selectedSingle.value;
  if (active) return formatDateValue(active, displayFormat.value, props.locale);
  return (
    props.placeholder ??
    (props.picker === 'month' ? text.value.placeholderMonth : text.value.placeholder)
  );
});

const hasValue = computed(() =>
  props.range ? Boolean(rangeStart.value || selectedRange.value) : Boolean(selectedSingle.value || pending.value),
);

const monthTitle = computed(() =>
  props.locale === 'zh-cn'
    ? `${viewDate.value.getFullYear()}年${viewDate.value.getMonth() + 1}月`
    : `${monthLabels(props.locale)[viewDate.value.getMonth()]} ${viewDate.value.getFullYear()}`,
);

const shownMonths = computed(() =>
  props.range ? [viewDate.value, addMonths(viewDate.value, 1)] : [viewDate.value],
);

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

/** 每个 body 的 42 格与全部状态，模板只做渲染。 */
const grids = computed<CellView[][]>(() =>
  shownMonths.value.map((month) =>
    monthMatrix(month).map((cell) => {
      const rangeState = props.range
        ? resolveRangeCell(
            cell.date,
            { rangeStart: rangeStart.value, rangeEnd: rangeEnd.value, hover: hover.value },
            selectedRange.value,
          )
        : { isStart: false, isEnd: false, inRange: false };
      return {
        key: cell.key,
        day: cell.date.getDate(),
        date: cell.date,
        outside: cell.outside,
        today: Boolean(today.value && sameDay(cell.date, today.value)),
        selected: props.range ? false : sameDay(cell.date, pending.value ?? selectedSingle.value ?? new Date(0)),
        rangeStart: rangeState.isStart,
        rangeEnd: rangeState.isEnd,
        inRange: rangeState.inRange,
        active: sameDay(cell.date, focusDate.value),
        disabled: isCellDisabled(cell.date),
        label: formatDayLabel(cell.date, props.locale),
      };
    }),
  ),
);

const monthCells = computed(() => monthLabels(props.locale));
const years = computed(() => yearGrid(viewDate.value));
const weekdays = computed(() => weekdayLabels(props.locale));
</script>

<template>
  <div
    v-bind="passedAttrs"
    ref="rootRef"
    data-part="root"
    :class="rootClass"
    :data-state="open ? 'open' : 'closed'"
    :data-disabled="disabled ? '' : undefined"
    @keydown="handleKeyDown"
  >
    <div
      ref="triggerRef"
      data-part="trigger"
      class="animal-date-picker__trigger"
      role="combobox"
      :aria-expanded="open"
      aria-haspopup="dialog"
      :aria-controls="open ? panelId : undefined"
      :aria-disabled="disabled || undefined"
      :aria-label="ariaLabel"
      :aria-labelledby="ariaLabelledby"
      :tabindex="disabled ? -1 : 0"
      @click="disabled ? undefined : setOpen(!open)"
    >
      <span
        data-part="value"
        class="animal-date-picker__value"
        :data-placeholder="hasValue ? undefined : ''"
      >
        {{ display }}
      </span>

      <button
        v-if="allowClear && hasValue && !disabled"
        type="button"
        data-part="clear"
        class="animal-date-picker__clear"
        :aria-label="text.clearAria"
        @click="handleClear"
        @mousedown.prevent
      >
        ×
      </button>

      <span data-part="icon" class="animal-date-picker__icon" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <rect x="1.8" y="2.8" width="10.4" height="9.4" rx="2" stroke="currentColor" stroke-width="1.4" />
          <path d="M1.8 5.8h10.4M4.6 1.6v2.4M9.4 1.6v2.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
        </svg>
      </span>
    </div>

    <div
      v-if="open"
      :id="panelId"
      data-part="panel"
      class="animal-date-picker__panel"
      :data-side="placement.side"
      :data-align="placement.align"
      role="dialog"
      :aria-label="text.panelAria"
      @mouseleave="hover = null"
    >
      <div data-part="header" class="animal-date-picker__header">
        <button
          type="button"
          data-part="prev"
          class="animal-date-picker__prev"
          :aria-label="mode === 'year' ? text.prevYear : text.prevMonth"
          :disabled="mode === 'year'"
          @click="mode === 'date' ? shiftView(-1) : undefined"
          @mousedown.prevent
        >
          ‹
        </button>
        <div data-part="nav" class="animal-date-picker__nav">
          <button
            v-if="mode === 'date'"
            type="button"
            data-part="title"
            class="animal-date-picker__title"
            :disabled="range"
            @click="range ? undefined : (mode = 'month')"
            @mousedown.prevent
          >
            {{ monthTitle }}
          </button>
          <button
            v-if="mode === 'month'"
            type="button"
            data-part="title"
            class="animal-date-picker__title"
            @click="mode = 'year'"
            @mousedown.prevent
          >
            {{ viewDate.getFullYear() }}
          </button>
          <span
            v-if="mode === 'year'"
            data-part="title"
            class="animal-date-picker__title animal-date-picker__title--static"
          >
            {{ years[0] }} – {{ years[11] }}
          </span>
        </div>
        <button
          type="button"
          data-part="next"
          class="animal-date-picker__next"
          :aria-label="mode === 'year' ? text.nextYear : text.nextMonth"
          :disabled="mode === 'year'"
          @click="mode === 'date' ? shiftView(1) : undefined"
          @mousedown.prevent
        >
          ›
        </button>
      </div>

      <div data-part="bodies" class="animal-date-picker__bodies">
        <div
          v-for="(month, index) in shownMonths"
          :key="index"
          data-part="body"
          class="animal-date-picker__body"
        >
          <template v-if="mode === 'date'">
            <div data-part="weekRow" class="animal-date-picker__week-row">
              <div
                v-for="label in weekdays"
                :key="label"
                data-part="weekCell"
                class="animal-date-picker__week-cell"
              >
                {{ label }}
              </div>
            </div>
            <div data-part="grid" class="animal-date-picker__grid" role="grid">
              <button
                v-for="cell in grids[index]"
                :key="cell.key"
                type="button"
                data-part="cell"
                class="animal-date-picker__cell"
                role="gridcell"
                :tabindex="cell.active ? 0 : -1"
                :aria-selected="cell.selected || cell.rangeStart || cell.rangeEnd"
                :aria-disabled="cell.disabled || undefined"
                :aria-label="cell.label"
                :data-outside="cell.outside ? '' : undefined"
                :data-today="cell.today ? '' : undefined"
                :data-selected="cell.selected ? '' : undefined"
                :data-range-start="cell.rangeStart ? '' : undefined"
                :data-range-end="cell.rangeEnd ? '' : undefined"
                :data-in-range="cell.inRange ? '' : undefined"
                :data-active="cell.active ? '' : undefined"
                :data-disabled="cell.disabled ? '' : undefined"
                @click="pickDate(cell.date)"
                @mouseenter="
                  range && rangeStart && !rangeEnd && sameMonth(cell.date, month)
                    ? (hover = cell.date)
                    : undefined
                "
              >
                {{ cell.day }}
              </button>
            </div>
          </template>

          <div
            v-if="mode === 'month'"
            data-part="grid"
            class="animal-date-picker__grid animal-date-picker__grid--panel"
          >
            <button
              v-for="(label, monthIndex) in monthCells"
              :key="label"
              type="button"
              data-part="panelCell"
              class="animal-date-picker__panel-cell"
              :data-selected="
                monthIndex === viewDate.getMonth() && sameMonth(viewDate, month) ? '' : undefined
              "
              @click="
                viewDate = createDate(month.getFullYear(), monthIndex, 1);
                focusDate = createDate(month.getFullYear(), monthIndex, 1);
                mode = 'date';
              "
              @mousedown.prevent
            >
              {{ label }}
            </button>
          </div>

          <div
            v-if="mode === 'year'"
            data-part="grid"
            class="animal-date-picker__grid animal-date-picker__grid--panel"
          >
            <button
              v-for="year in years"
              :key="year"
              type="button"
              data-part="panelCell"
              class="animal-date-picker__panel-cell"
              :data-selected="year === viewDate.getFullYear() ? '' : undefined"
              @click="
                viewDate = createDate(year, viewDate.getMonth(), 1);
                focusDate = createDate(year, viewDate.getMonth(), 1);
                mode = 'month';
              "
              @mousedown.prevent
            >
              {{ year }}
            </button>
          </div>
        </div>
      </div>

      <div data-part="footer" class="animal-date-picker__footer">
        <button
          v-if="showToday"
          type="button"
          data-part="today"
          class="animal-date-picker__today"
          @click="handleToday"
          @mousedown.prevent
        >
          {{ text.today }}
        </button>
        <button
          type="button"
          data-part="confirm"
          class="animal-date-picker__confirm"
          @click="confirm"
          @mousedown.prevent
        >
          {{ text.confirm }}
        </button>
      </div>
    </div>
  </div>
</template>

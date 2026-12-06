<script setup lang="ts">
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
} from '@animal-island/core';
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from '@animal-island/vue-icons';
import { computed, nextTick, onMounted, ref, useAttrs, watch } from 'vue';
import type { ClassValue } from 'vue';

import { useScopedMessages } from '../internal/environment.js';
import type { CalendarEmits, CalendarProps } from './types.js';

defineOptions({ name: 'Calendar', inheritAttrs: false });

const props = withDefaults(defineProps<CalendarProps>(), {
  value: undefined,
  defaultValue: undefined,
  panelValue: undefined,
  defaultPanelValue: undefined,
  events: () => [],
  showEventTime: true,
  draggableEvents: false,
  locale: 'zh-cn',
  messages: undefined,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  className: undefined,
});

const emit = defineEmits<CalendarEmits>();
const attrs = useAttrs();
const text = useScopedMessages('calendar', () => props.messages);

const innerValue = ref<string | null>(props.defaultValue ?? null);
const innerPanel = ref<Date>(
  parseMonthValue(props.defaultPanelValue) ?? startOfMonth(new Date()),
);
const focusDate = ref<Date>(
  parseDateValue(props.defaultValue) ?? startOfMonth(new Date()),
);
const drag = ref<{ anchor: Date; head: Date } | null>(null);
const today = ref<Date | null>(null);
const rootRef = ref<HTMLElement | null>(null);
/**
 * 键盘移动光标后要把 DOM 焦点搬到新的 active 格子。
 *
 * 翻月会重建整张网格，旧格子被卸载，焦点落回 body —— 下一次按键就变成
 * 页面滚动而不是翻月。标记只由键盘分支置位，点击与受控赋值不抢焦点。
 */
let pendingFocus = false;

onMounted(() => {
  today.value = new Date();
});

const controlled = computed(() => isControlled(props.value));
const selectedValue = computed(() => (controlled.value ? (props.value ?? null) : innerValue.value));
const selectedDate = computed(() => parseDateValue(selectedValue.value));

const controlledPanel = computed(() => isControlled(props.panelValue));
const viewDate = computed(() =>
  controlledPanel.value
    ? (parseMonthValue(props.panelValue) ?? innerPanel.value)
    : innerPanel.value,
);

watch([viewDate, focusDate], async () => {
  if (!pendingFocus) return;
  pendingFocus = false;
  await nextTick();
  rootRef.value
    ?.querySelector<HTMLElement>('[data-part="cell"][data-active]')
    ?.focus({ preventScroll: true });
});

const gridStart = computed(() => gridStartOf(viewDate.value));
const weeks = computed(() => monthMatrix(viewDate.value));
/**
 * 拖拽期间合成一条预览事项，与真实事项一起走同一套布局函数 ——
 * 这样拖动时它落在哪一行、跨几列，与松手后的结果完全一致。
 */
const previewEvent = computed(() => {
  if (!drag.value) return null;
  const { start, end } = resolveDragRange(drag.value.anchor, drag.value.head);
  if (start === end) return null;
  return { title: '', start, end, color: 'teal' as const, preview: true };
});

const layout = computed(() =>
  layoutCalendarEvents(
    previewEvent.value ? [...props.events, previewEvent.value] : props.events,
    gridStart.value,
  ),
);

const passedAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  return rest;
});

const rootClass = computed<ClassValue>(() => ['animal-calendar', props.className, attrs['class'] as ClassValue]);

function changePanel(next: Date) {
  if (!controlledPanel.value) innerPanel.value = startOfMonth(next);
  emit('update:panelValue', toMonthValue(next));
  emit('panelChange', toMonthValue(next));
}

function pick(date: Date) {
  const next = toDayValue(date);
  if (!controlled.value) innerValue.value = next;
  emit('update:value', next);
  emit('change', next);
  // 点选上下月补位格时，面板跟着到该日期所在月份。
  if (!sameMonth(date, viewDate.value)) changePanel(date);
}

watch(selectedValue, (next) => {
  const parsed = parseDateValue(next);
  if (parsed) focusDate.value = parsed;
});

function inDragRange(date: Date): boolean {
  if (!drag.value) return false;
  const { start, end } = normalizeRange(drag.value.anchor, drag.value.head);
  return sameDay(date, start) || sameDay(date, end) || isBetweenDay(date, start, end);
}

function handlePointerDown(date: Date, event: PointerEvent) {
  if (!props.draggableEvents) return;
  if (event.button !== 0) return;
  drag.value = { anchor: date, head: date };
}

function handlePointerEnter(date: Date) {
  if (!drag.value) return;
  drag.value = { anchor: drag.value.anchor, head: date };
}

function endDrag() {
  if (!drag.value) return;
  const range = resolveDragRange(drag.value.anchor, drag.value.head);
  const moved = range.start !== range.end;
  drag.value = null;
  if (moved) emit('eventCreate', range.start, range.end);
}

function handleToday() {
  const now = today.value ?? new Date();
  changePanel(startOfMonth(now));
  focusDate.value = now;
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
    const next = addDays(focusDate.value, delta);
    focusDate.value = next;
    if (
      next.getMonth() !== viewDate.value.getMonth() ||
      next.getFullYear() !== viewDate.value.getFullYear()
    ) {
      changePanel(next);
    }
    return;
  }

  if (event.key === 'PageUp' || event.key === 'PageDown') {
    event.preventDefault();
    pendingFocus = true;
    const next = addMonths(focusDate.value, event.key === 'PageUp' ? -1 : 1);
    focusDate.value = next;
    changePanel(next);
    return;
  }

  if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault();
    pendingFocus = true;
    const next = addDays(
      focusDate.value,
      event.key === 'Home' ? -focusDate.value.getDay() : 6 - focusDate.value.getDay(),
    );
    focusDate.value = next;
    return;
  }

  if (event.key === 'Enter' || event.key === ' ') {
    if ((event.target as HTMLElement)?.getAttribute('data-part') !== 'cell') {
      event.preventDefault();
      pick(focusDate.value);
    }
  }
}

/** 每个格子的状态，模板只做渲染。 */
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

const cellRows = computed<CellView[][]>(() =>
  Array.from({ length: 6 }, (_, weekIndex) =>
    weeks.value.slice(weekIndex * 7, (weekIndex + 1) * 7).map((cell: CalendarCell) => ({
      key: cell.key,
      day: cell.date.getDate(),
      date: cell.date,
      outside: cell.outside,
      today: Boolean(today.value && sameDay(cell.date, today.value)),
      selected: Boolean(selectedDate.value && sameDay(cell.date, selectedDate.value)),
      active: sameDay(cell.date, focusDate.value),
      inRange: inDragRange(cell.date),
    })),
  ),
);

/** 每一周的事项片段与本格溢出数。 */
const weekSegments = computed<CalendarEventSegment[][]>(() =>
  Array.from({ length: 6 }, (_, weekIndex) =>
    layout.value.segments.filter(
      (segment) =>
        segment.firstIndex >= weekIndex * 7 && segment.firstIndex < (weekIndex + 1) * 7,
    ),
  ),
);

const weekOverflow = computed<number[][]>(() =>
  Array.from({ length: 6 }, (_, weekIndex) =>
    layout.value.overflow.slice(weekIndex * 7, (weekIndex + 1) * 7),
  ),
);

/** 预览事项追加在数组末尾，索引越界即预览。 */
function isPreview(segment: { eventIndex: number }): boolean {
  return previewEvent.value !== null && segment.eventIndex === props.events.length;
}

function segmentEvent(segment: { eventIndex: number }) {
  return isPreview(segment) ? previewEvent.value : props.events[segment.eventIndex];
}

function eventTimeOf(start: string): string {
  const match = /[T ](\d{1,2}):(\d{2})/.exec(start);
  return match ? `${match[1]!.padStart(2, '0')}:${match[2]}` : '';
}

const weekdays = computed(() => weekdayLabels(props.locale));
const title = computed(() =>
  props.locale === 'zh-cn'
    ? `${viewDate.value.getFullYear()}年${viewDate.value.getMonth() + 1}月`
    : formatDateValue(startOfMonth(viewDate.value), 'MMMM YYYY', props.locale),
);
</script>

<template>
  <div
    v-bind="passedAttrs"
    ref="rootRef"
    data-part="root"
    :class="rootClass"
    role="group"
    :aria-label="ariaLabel ?? text.ariaLabel"
    :aria-labelledby="ariaLabelledby"
    :data-dragging="drag ? '' : undefined"
    @keydown="handleKeyDown"
    @pointerup="endDrag"
    @pointerleave="endDrag"
  >
    <div data-part="header" class="animal-calendar__header">
      <div data-part="nav" class="animal-calendar__nav">
        <button
          type="button"
          data-part="prevYear"
          class="animal-calendar__prev-year"
          :aria-label="text.prevYear"
          @click="changePanel(addMonths(viewDate, -12))"
        >
          <ChevronLeftIcon :size="14" />
        </button>
        <button
          type="button"
          data-part="prev"
          class="animal-calendar__prev"
          :aria-label="text.prevMonth"
          @click="changePanel(addMonths(viewDate, -1))"
        >
          <ChevronLeftIcon :size="16" />
        </button>
      </div>

      <div data-part="title" class="animal-calendar__title">
        <CalendarIcon data-part="icon" class="animal-calendar__icon" :size="16" />
        <span>{{ title }}</span>
      </div>

      <div data-part="nav" class="animal-calendar__nav">
        <button
          type="button"
          data-part="today"
          class="animal-calendar__today"
          @click="handleToday"
        >
          {{ text.today }}
        </button>
        <button
          type="button"
          data-part="next"
          class="animal-calendar__next"
          :aria-label="text.nextMonth"
          @click="changePanel(addMonths(viewDate, 1))"
        >
          <ChevronRightIcon :size="16" />
        </button>
        <button
          type="button"
          data-part="nextYear"
          class="animal-calendar__next-year"
          :aria-label="text.nextYear"
          @click="changePanel(addMonths(viewDate, 12))"
        >
          <ChevronRightIcon :size="14" />
        </button>
      </div>
    </div>

    <div data-part="weekRow" class="animal-calendar__week-row">
      <div
        v-for="label in weekdays"
        :key="label"
        data-part="weekCell"
        class="animal-calendar__week-cell"
      >
        {{ label }}
      </div>
    </div>

    <div data-part="grid" class="animal-calendar__grid" role="grid">
      <div
        v-for="(cells, weekIndex) in cellRows"
        :key="weekIndex"
        data-part="week"
        role="row"
        class="animal-calendar__week"
      >
        <button
          v-for="cell in cells"
          :key="cell.key"
          type="button"
          data-part="cell"
          class="animal-calendar__cell"
          role="gridcell"
          :tabindex="cell.active ? 0 : -1"
          :aria-selected="cell.selected"
          :aria-label="formatDayLabel(cell.date, locale)"
          :data-outside="cell.outside ? '' : undefined"
          :data-today="cell.today ? '' : undefined"
          :data-selected="cell.selected ? '' : undefined"
          :data-active="cell.active ? '' : undefined"
          :data-in-range="cell.inRange ? '' : undefined"
          @click="
            focusDate = cell.date;
            pick(cell.date);
          "
          @pointerdown="handlePointerDown(cell.date, $event)"
          @pointerenter="handlePointerEnter(cell.date)"
        >
          <span data-part="dayNumber" class="animal-calendar__day-number">{{ cell.day }}</span>
        </button>

        <div data-part="events" class="animal-calendar__events">
          <div
            v-for="segment in weekSegments[weekIndex]"
            :key="`${segment.eventIndex}-${segment.firstIndex}`"
            data-part="event"
            class="animal-calendar__event"
            :class='segmentEvent(segment)?.color && `animal-calendar__event--${segmentEvent(segment)?.color}`'
            :data-continues-from="segment.continuesFrom ? '' : undefined"
            :data-continues-to="segment.continuesTo ? '' : undefined"
            :data-preview="isPreview(segment) ? '' : undefined"
            :style="{
              '--calendar-column': segment.column,
              '--calendar-span': segment.span,
              '--calendar-row': segment.row,
            }"
            :title="
              typeof events[segment.eventIndex]?.title === 'string'
                ? (events[segment.eventIndex]?.title as string)
                : undefined
            "
          >
            <span
              v-if="!isPreview(segment) && showEventTime && !segment.continuesFrom"
              data-part="eventTime"
              class="animal-calendar__event-time"
            >
              {{ eventTimeOf(segmentEvent(segment)?.start ?? '') }}
            </span>
            <span
              v-if="!isPreview(segment)"
              data-part="eventTitle"
              class="animal-calendar__event-title"
            >
              {{ segmentEvent(segment)?.title }}
            </span>
          </div>

          <template v-for="(count, offset) in weekOverflow[weekIndex]" :key="offset">
            <span
              v-if="count > 0"
              data-part="overflow"
              class="animal-calendar__overflow"
              :style="{ '--calendar-column': offset }"
              :aria-label="text.overflow.replace('{count}', String(count))"
            >
              {{ `+${count}` }}
            </span>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

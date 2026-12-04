<script setup lang="ts">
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
import { computed, nextTick, onBeforeUnmount, ref, useAttrs, watch } from 'vue';
import type { ClassValue } from 'vue';

import { useScopedMessages } from '../internal/environment.js';
import { useInstanceId } from '../internal/id.js';
import type { TimePickerEmits, TimePickerProps } from './types.js';

defineOptions({ name: 'TimePicker', inheritAttrs: false });

const props = withDefaults(defineProps<TimePickerProps>(), {
  value: undefined,
  defaultValue: null,
  placeholder: undefined,
  disabled: false,
  allowClear: false,
  size: 'middle',
  status: undefined,
  format: 'HH:mm:ss',
  hourStep: 1,
  minuteStep: 1,
  secondStep: 1,
  open: undefined,
  messages: undefined,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  className: undefined,
});

const emit = defineEmits<TimePickerEmits>();
const attrs = useAttrs();
const text = useScopedMessages('time-picker', () => props.messages);

const innerValue = ref<string | null>(props.defaultValue ?? null);
const innerOpen = ref(false);
const pending = ref<TimePart | null>(null);
const placement = ref<TimePanelPlacement>({ side: 'below', align: 'start' });

const rootRef = ref<HTMLElement | null>(null);
const triggerRef = ref<HTMLElement | null>(null);
const hourListRef = ref<HTMLElement | null>(null);
const minuteListRef = ref<HTMLElement | null>(null);
const secondListRef = ref<HTMLElement | null>(null);

const controlled = computed(() => isControlled(props.value));
const currentValue = computed(() => (controlled.value ? (props.value ?? null) : innerValue.value));
const parsed = computed(() => parseTimeValue(currentValue.value));
const open = computed(() => (props.open !== undefined ? props.open : innerOpen.value));
const showSeconds = computed(() => hasSecondsToken(props.format));

const instanceId = useInstanceId('animal-time-picker');
const panelId = `${instanceId}-panel`;

const columns = computed(() =>
  timePartOptions(props.format, {
    hours: props.hourStep,
    minutes: props.minuteStep,
    seconds: props.secondStep,
  }),
);

const pad2 = (value: number) => String(value).padStart(2, '0');

interface ColumnDef {
  key: 'h' | 'm' | 's';
  title: string;
  unit: string;
  values: number[];
}

/** 三列的标题、单位与取值范围；秒列只在 format 含裸 ss 时出现。 */
const columnDefs = computed<ColumnDef[]>(() => {
  const list: ColumnDef[] = [
    { key: 'h', title: text.value.hourUnit, unit: text.value.hourUnit, values: columns.value.hours },
    { key: 'm', title: text.value.minuteUnit, unit: text.value.minuteUnit, values: columns.value.minutes },
  ];
  if (showSeconds.value) {
    list.push({
      key: 's',
      title: text.value.secondUnit,
      unit: text.value.secondUnit,
      values: columns.value.seconds,
    });
  }
  return list;
});

/** 三个列表的模板 ref；v-for 里用函数式 ref，按列 key 分发。 */
function setListRef(key: 'h' | 'm' | 's', el: unknown) {
  const node = el instanceof HTMLElement ? el : null;
  if (key === 'h') hourListRef.value = node;
  else if (key === 'm') minuteListRef.value = node;
  else secondListRef.value = node;
}

function pickValue(key: 'h' | 'm' | 's', value: number) {
  const base = pending.value ?? { h: 0, m: 0, s: 0 };
  pending.value =
    key === 'h' ? { ...base, h: value } : key === 'm' ? { ...base, m: value } : { ...base, s: value };
}

const display = computed(() => {
  if (open.value && pending.value) return formatTimeValue(pending.value, props.format);
  if (parsed.value) return formatTimeValue(parsed.value, props.format);
  return props.placeholder ?? text.value.placeholder;
});

const rootClass = computed<ClassValue>(() => [
  'animal-time-picker',
  `animal-time-picker--${props.size}`,
  !showSeconds.value && 'animal-time-picker--two-columns',
  props.status && `animal-time-picker--${props.status}`,
  props.className,
  attrs['class'] as ClassValue,
]);
const passedAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  return rest;
});

function setOpen(next: boolean) {
  if (props.open === undefined) innerOpen.value = next;
  emit('update:open', next);
  emit('openChange', next);
}

function confirm() {
  const part = pending.value;
  if (!part) return;
  const next = toTimeValue(part);
  if (next !== currentValue.value) {
    if (!controlled.value) innerValue.value = next;
    emit('update:value', next);
    emit('change', next);
  }
  setOpen(false);
  triggerRef.value?.focus();
}

function handleNow() {
  const now = new Date();
  pending.value = { h: now.getHours(), m: now.getMinutes(), s: now.getSeconds() };
}

function handleClear(event: Event) {
  event.stopPropagation();
  if (!controlled.value) innerValue.value = null;
  emit('update:value', null);
  emit('change', null);
  triggerRef.value?.focus();
}

function handleKeyDown(event: KeyboardEvent) {
  if (props.disabled) return;

  if (!open.value) {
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
    triggerRef.value?.focus();
    return;
  }

  // 只有 trigger 上的 Enter 表示「确定」；列项上的 Enter 交给原生 click 选中。
  if (event.key === 'Enter' && event.target === triggerRef.value) {
    event.preventDefault();
    confirm();
  }
}

function handleBlur(event: FocusEvent) {
  if (!open.value) return;
  const next = event.relatedTarget as Node | null;
  if (next && !(event.currentTarget as HTMLElement).contains(next)) setOpen(false);
}

function handlePointerDown(event: MouseEvent) {
  if (rootRef.value && !rootRef.value.contains(event.target as Node)) setOpen(false);
}

watch(open, async (isOpen) => {
  if (!isOpen) return;

  const part = parseTimeValue(currentValue.value) ?? { h: 0, m: 0, s: 0 };
  pending.value = part;

  if (rootRef.value) {
    placement.value = computeTimePanelPlacement({
      trigger: rootRef.value.getBoundingClientRect(),
      viewport: { width: window.innerWidth, height: window.innerHeight },
      panelWidth: showSeconds.value
        ? TIME_PICKER_PANEL_WIDTH
        : TIME_PICKER_PANEL_WIDTH_NO_SECONDS,
    });
  }

  await nextTick();
  const center = (list: HTMLElement | null, unit: number, step: number) => {
    if (!list) return;
    list.scrollTop = timeListScrollTop(unit, step, list.clientHeight, TIME_PICKER_ITEM_HEIGHT);
  };
  center(hourListRef.value, part.h, props.hourStep);
  center(minuteListRef.value, part.m, props.minuteStep);
  if (showSeconds.value) center(secondListRef.value, part.s, props.secondStep);
});

watch(open, (isOpen, _old, onCleanup) => {
  if (!isOpen) return;
  document.addEventListener('mousedown', handlePointerDown);
  onCleanup(() => document.removeEventListener('mousedown', handlePointerDown));
});

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handlePointerDown);
});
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
    @blur="handleBlur"
  >
    <div
      ref="triggerRef"
      data-part="trigger"
      class="animal-time-picker__trigger"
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
        class="animal-time-picker__value"
        :data-placeholder="parsed || (open && pending) ? undefined : ''"
      >
        {{ display }}
      </span>

      <button
        v-if="allowClear && currentValue && !disabled"
        type="button"
        data-part="clear"
        class="animal-time-picker__clear"
        :aria-label="text.clearAria"
        @click="handleClear"
        @mousedown.prevent
      >
        ×
      </button>

      <span data-part="icon" class="animal-time-picker__icon" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="7" r="5.5" stroke="currentColor" stroke-width="1.4" />
          <path d="M7 4.2V7l2 1.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
        </svg>
      </span>
    </div>

    <div
      v-if="open"
      :id="panelId"
      data-part="panel"
      class="animal-time-picker__panel"
      :data-side="placement.side"
      :data-align="placement.align"
      role="dialog"
      :aria-label="text.panelAria"
    >
      <div data-part="columns" class="animal-time-picker__columns">
        <div
          v-for="column in columnDefs"
          :key="column.key"
          data-part="column"
          class="animal-time-picker__column"
        >
          <div data-part="columnTitle" class="animal-time-picker__column-title">
            {{ column.title }}
          </div>
          <div
            :ref="(el) => setListRef(column.key, el)"
            data-part="list"
            class="animal-time-picker__list"
          >
            <button
              v-for="value in column.values"
              :key="value"
              type="button"
              data-part="option"
              class="animal-time-picker__option"
              :data-selected="pending && pending[column.key] === value ? '' : undefined"
              :aria-label="`${value} ${column.unit}`"
              @click="pickValue(column.key, value)"
              @mousedown.prevent
            >
              {{ pad2(value) }}
            </button>
          </div>
        </div>
      </div>

      <div data-part="footer" class="animal-time-picker__footer">
        <button
          type="button"
          data-part="now"
          class="animal-time-picker__now"
          @click="handleNow"
          @mousedown.prevent
        >
          {{ text.now }}
        </button>
        <button
          type="button"
          data-part="confirm"
          class="animal-time-picker__confirm"
          @click="confirm"
          @mousedown.prevent
        >
          {{ text.confirm }}
        </button>
      </div>
    </div>
  </div>
</template>
